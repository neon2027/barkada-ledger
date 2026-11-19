<?php

use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function barkadaRidePayload(array $overrides = []): array
{
    return [
        'provider' => 'Grab',
        'pickup' => 'Glorietta, Makati',
        'destination' => 'Poblacion, Makati',
        'fare' => '500.00',
        'booker_rode' => true,
        'rider_ids' => [],
        ...$overrides,
    ];
}

test('two members can log separate cars and exact splits in one outing', function () {
    [$ana, $bea, $javi, $miguel] = User::factory()->count(4)->create()->all();
    $group = Barkada::factory()->create(['owner_id' => $ana->id]);
    $group->members()->attach([$bea->id, $javi->id, $miguel->id]);

    $this->actingAs($miguel)->post(route('barkadas.outings.store', $group), [
        'name' => 'Dinner in Poblacion',
        'outing_date' => '2026-11-19',
    ])->assertRedirect();
    $outing = $group->outings()->sole();
    $outingUrl = route('barkadas.outings.show', [$group, $outing]);
    $storeUrl = route('barkadas.outings.rides.store', [$group, $outing]);

    $this->actingAs($ana)->post($storeUrl, barkadaRidePayload(['rider_ids' => [$javi->id, $bea->id]]))
        ->assertRedirect($outingUrl);
    $this->actingAs($miguel)->post($storeUrl, barkadaRidePayload([
        'provider' => 'GreenGSM',
        'pickup' => 'BGC High Street',
        'fare' => '385.5',
        'booker_rode' => false,
        'rider_ids' => [$javi->id, $bea->id],
    ]))->assertRedirect($outingUrl);

    [$first, $second] = $outing->rides()->orderBy('id')->get()->all();
    expect($first->shares()->pluck('amount_centavos', 'user_id')->all())
        ->toBe([$ana->id => 16_667, $bea->id => 16_667, $javi->id => 16_666]);
    expect($second->shares()->pluck('amount_centavos', 'user_id')->all())
        ->toBe([$bea->id => 19_275, $javi->id => 19_275]);

    $this->actingAs($bea)->get($outingUrl)->assertInertia(fn (Assert $page) => $page
        ->component('barkadas/outings/show')
        ->where('outing.date', '2026-11-19')
        ->has('rides', 2)
        ->where('rides.0.provider', 'Grab')
        ->where('rides.0.booker.id', $ana->id)
        ->where('rides.0.destination', 'Poblacion, Makati')
        ->where('rides.0.shares.0.is_booker_share', true)
        ->where('rides.1.provider', 'GreenGSM')
        ->where('rides.1.pickup', 'BGC High Street')
        ->where('rides.1.booker.id', $miguel->id)
        ->where('rides.1.can_manage', false)
        ->has('rides.1.shares', 2));
});

test('riders outside the current Barkada cannot be added', function () {
    $group = Barkada::factory()->create();
    $outing = Outing::factory()->for($group)->create();
    $outsider = User::factory()->create();

    $this->actingAs(User::findOrFail($group->owner_id))
        ->post(route('barkadas.outings.rides.store', [$group, $outing]), barkadaRidePayload(['rider_ids' => [$outsider->id]]))
        ->assertSessionHasErrors('rider_ids');

    $this->assertDatabaseEmpty('rides');
});

test('a booker can name an unlisted provider and switch the ride to inDrive', function () {
    [$booker, $rider] = User::factory()->count(2)->create()->all();
    $group = Barkada::factory()->create(['owner_id' => $booker->id]);
    $group->members()->attach($rider);
    $outing = Outing::factory()->for($group)->create();
    $outingUrl = route('barkadas.outings.show', [$group, $outing]);

    $this->actingAs($booker)->post(route('barkadas.outings.rides.store', [$group, $outing]), barkadaRidePayload([
        'provider' => 'Other',
        'provider_name' => 'Airport Transfer Co.',
        'rider_ids' => [$rider->id],
    ]))->assertRedirect($outingUrl);
    $ride = $outing->rides()->sole();

    $this->get($outingUrl)->assertInertia(fn (Assert $page) => $page
        ->where('rides.0.provider', 'Other')
        ->where('rides.0.provider_name', 'Airport Transfer Co.'));
    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('payments.items.0.provider_name', 'Airport Transfer Co.'));

    $this->patch(route('barkadas.outings.rides.update', [$group, $outing, $ride]), [
        'provider' => 'inDrive',
        'provider_name' => 'Airport Transfer Co.',
        'pickup' => $ride->pickup,
        'destination' => $ride->destination,
    ])->assertRedirect($outingUrl);

    $this->assertDatabaseHas('rides', ['id' => $ride->id, 'provider' => 'inDrive', 'provider_name' => null]);
});

test('invalid ride entries leave the outing unchanged', function (string $field, array $overrides) {
    $owner = User::factory()->create();
    $friend = User::factory()->create();
    $group = Barkada::factory()->create(['owner_id' => $owner->id]);
    $group->members()->attach($friend);
    $outing = Outing::factory()->for($group)->create();

    if ($field === 'rider_ids.1') {
        $overrides['rider_ids'] = [$friend->id, $friend->id];
    }

    $this->actingAs($owner)
        ->post(route('barkadas.outings.rides.store', [$group, $outing]), barkadaRidePayload($overrides))
        ->assertSessionHasErrors($field);

    $this->assertDatabaseEmpty('rides');
})->with([
    'sub-centavo fare' => ['fare', ['fare' => '125.333']],
    'zero fare' => ['fare', ['fare' => '0.00']],
    'invalid provider' => ['provider', ['provider' => 'Unknown']],
    'missing custom provider name' => ['provider_name', ['provider' => 'Other']],
    'duplicate rider' => ['rider_ids.1', []],
    'empty rider list' => ['rider_ids', ['booker_rode' => false]],
]);

test('outings and rides are scoped to their actual parents', function () {
    $owner = User::factory()->create();
    $group = Barkada::factory()->create(['owner_id' => $owner->id]);
    $anotherGroup = Barkada::factory()->create(['owner_id' => $owner->id]);
    $outing = Outing::factory()->for($group)->create();
    $otherOuting = Outing::factory()->for($group)->create();
    $ride = Ride::factory()->for($otherOuting)->create();

    $this->actingAs($owner)->get(route('barkadas.outings.show', [$anotherGroup, $outing]))->assertNotFound();
    $this->patch(route('barkadas.outings.rides.update', [$group, $outing, $ride]), barkadaRidePayload())->assertNotFound();
    $this->actingAs(User::factory()->create())->get(route('barkadas.outings.show', [$group, $outing]))->assertNotFound();
});
