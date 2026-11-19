<?php

use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

function publicLandmarkPins(): array
{
    return [
        'pickup' => ['lat' => 14.5512, 'lng' => 121.0249],
        'destination' => ['lat' => 14.5654, 'lng' => 121.0327],
    ];
}

function pinnedRidePayload(array $pins): array
{
    return [
        'provider' => 'Grab',
        'pickup' => 'Glorietta, Makati',
        'destination' => 'Poblacion, Makati',
        'fare' => '500.00',
        'booker_rode' => true,
        'rider_ids' => [],
        'pins' => $pins,
    ];
}

test('a booker can preview a road route and save it for other group members', function () {
    $booker = User::factory()->create();
    $friend = User::factory()->create();
    $group = Barkada::factory()->create(['owner_id' => $booker->id]);
    $group->members()->attach($friend);
    $outing = Outing::factory()->for($group)->create();
    $pins = publicLandmarkPins();
    $path = [[121.0249, 14.5512], [121.0299, 14.5602], [121.0327, 14.5654]];
    config([
        'services.barkada.routing_url' => 'https://routing.example.test',
        'inertia.ssr.enabled' => false,
    ]);
    Http::preventStrayRequests();
    Http::fake([
        'https://routing.example.test/route/v1/driving/121.024900,14.551200;121.032700,14.565400?*' => Http::response([
            'code' => 'Ok',
            'routes' => [
                ['distance' => 2241.2, 'duration' => 367.1, 'geometry' => ['coordinates' => $path]],
            ],
        ]),
    ]);

    $this->actingAs($booker)->postJson(route('barkadas.route-preview', $group), ['pins' => $pins])
        ->assertOk()
        ->assertExactJson(['route' => ['distance_m' => 2241, 'duration_s' => 367, 'path' => $path]]);
    $this->post(route('barkadas.outings.rides.store', [$group, $outing]), pinnedRidePayload($pins))
        ->assertRedirectToRoute('barkadas.outings.show', [$group, $outing]);

    Http::assertSentCount(1);
    expect($outing->rides()->sole()->route_map)->toBe([...$pins, 'route' => [
        'distance_m' => 2241,
        'duration_s' => 367,
        'path' => $path,
    ]]);
    $this->actingAs($friend)->get(route('barkadas.outings.show', [$group, $outing]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('rides.0.route_map.pickup', $pins['pickup'])
            ->where('rides.0.route_map.destination', $pins['destination'])
            ->where('rides.0.route_map.route.path', $path));
});

test('a ride can keep both pins when the routing service is unavailable', function () {
    $group = Barkada::factory()->create();
    $outing = Outing::factory()->for($group)->create();
    $pins = publicLandmarkPins();
    config(['services.barkada.routing_url' => 'https://routing.example.test']);
    Http::preventStrayRequests();
    Http::fake(['https://routing.example.test/route/v1/driving/*' => Http::failedConnection()]);

    $this->actingAs(User::findOrFail($group->owner_id))
        ->post(route('barkadas.outings.rides.store', [$group, $outing]), pinnedRidePayload($pins))
        ->assertRedirectToRoute('barkadas.outings.show', [$group, $outing]);

    Http::assertSentCount(1);
    expect($outing->rides()->sole()->route_map)->toBe([...$pins, 'route' => null]);
});

test('only members can preview routes and incomplete pin pairs are rejected', function () {
    $group = Barkada::factory()->create();
    $url = route('barkadas.route-preview', $group);
    $pins = publicLandmarkPins();
    Http::preventStrayRequests();

    $this->actingAs(User::factory()->create())->postJson($url, ['pins' => $pins])->assertNotFound();
    $this->actingAs(User::findOrFail($group->owner_id))
        ->postJson($url, ['pins' => ['pickup' => $pins['pickup']]])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('pins.destination');

    Http::assertNothingSent();
});

test('editing ride details preserves saved pins until the booker clears them', function () {
    $group = Barkada::factory()->create();
    $outing = Outing::factory()->for($group)->create();
    $map = [...publicLandmarkPins(), 'route' => null];
    $ride = Ride::factory()->for($outing)->create(['route_map' => $map]);
    $update = route('barkadas.outings.rides.update', [$group, $outing, $ride]);
    $details = ['provider' => 'Grab', 'pickup' => 'Glorietta', 'destination' => 'Poblacion'];
    Http::preventStrayRequests();

    $this->actingAs(User::findOrFail($group->owner_id))->patch($update, $details)
        ->assertRedirectToRoute('barkadas.outings.show', [$group, $outing]);
    expect($ride->refresh()->route_map)->toBe($map);

    $this->patch($update, [...$details, 'pins' => null])->assertRedirect();
    expect($ride->refresh()->route_map)->toBeNull();

    Http::assertNothingSent();
});
