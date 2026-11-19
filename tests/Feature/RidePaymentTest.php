<?php

use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\RideShare;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function makeBarkadaPayment(): array
{
    [$booker, $friend] = User::factory()->count(2)->create()->all();
    $group = Barkada::factory()->create(['owner_id' => $booker->id]);
    $group->members()->attach($friend);
    $outing = Outing::factory()->for($group)->create();
    $ride = Ride::factory()->for($outing)->create();
    $bookerShare = RideShare::factory()->for($ride)->create(['amount_centavos' => 25_000]);
    $friendShare = RideShare::factory()->for($ride)->create([
        'user_id' => $friend->id,
        'amount_centavos' => 25_000,
        'is_booker_share' => false,
    ]);

    return [$booker, $friend, $group, $outing, $ride, $bookerShare, $friendShare];
}

test('the booker can mark payments paid and undo them while balances update', function () {
    [$booker, $friend, $group, $outing, $ride, , $share] = makeBarkadaPayment();
    $url = route('barkadas.outings.rides.shares.update', [$group, $outing, $ride, $share]);
    $outingUrl = route('barkadas.outings.show', [$group, $outing]);
    $this->freezeTime();

    $this->actingAs($booker)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('balances.to_collect_centavos', 25_000)
        ->where('collected_payments', ['count' => 0, 'total_centavos' => 0])
        ->where('payments.items.0.friend_name', $friend->name)
        ->where('payments.items.0.ride_id', $ride->id));

    $this->patch($url, ['paid' => true])->assertRedirect($outingUrl);
    expect($share->refresh()->paid_at)->not->toBeNull();
    $originalPaymentDate = $share->paid_at->toIso8601String();

    $this->travel(1)->minute();
    $this->patch($url, ['paid' => true])->assertRedirect($outingUrl);
    expect($share->refresh()->paid_at->toIso8601String())->toBe($originalPaymentDate);

    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('balances.to_collect_centavos', 0)
        ->where('collected_payments', ['count' => 1, 'total_centavos' => 25_000]));

    $this->actingAs($friend)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('balances.you_owe_centavos', 0)
        ->where('collected_payments', ['count' => 0, 'total_centavos' => 0])
        ->has('payments.items', 0));

    $this->actingAs($booker)->patch($url, ['paid' => false])->assertRedirect($outingUrl);
    expect($share->refresh()->paid_at)->toBeNull();

    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('collected_payments', ['count' => 0, 'total_centavos' => 0]));

    $this->actingAs($friend)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('balances.you_owe_centavos', 25_000)
        ->where('payments.items.0.friend_name', $booker->name));
});

test('only the booker can record someone else’s reimbursement on the correct ride', function () {
    [$booker, $friend, $group, $outing, $ride, $bookerShare, $friendShare] = makeBarkadaPayment();
    $anotherRide = Ride::factory()->for($outing)->create();
    $anotherShare = RideShare::factory()->for($anotherRide)->create();

    $this->actingAs($friend)->patch(route('barkadas.outings.rides.shares.update', [$group, $outing, $ride, $friendShare]), ['paid' => true])
        ->assertForbidden();
    $this->actingAs($booker)->patch(route('barkadas.outings.rides.shares.update', [$group, $outing, $ride, $anotherShare]), ['paid' => true])
        ->assertNotFound();
    $this->patch(route('barkadas.outings.rides.shares.update', [$group, $outing, $ride, $bookerShare]), ['paid' => true])
        ->assertSessionHasErrors('paid');

    expect($friendShare->refresh()->paid_at)->toBeNull();
    expect($bookerShare->refresh()->paid_at)->toBeNull();
});

test('payment records protect a fare split while trip details remain editable', function () {
    [$booker, $friend, $group, $outing, $ride, , $share] = makeBarkadaPayment();
    $share->update(['paid_at' => now()]);
    $route = route('barkadas.outings.rides.update', [$group, $outing, $ride]);
    $details = ['provider' => 'GreenGSM', 'pickup' => 'Makati', 'destination' => 'Manila'];
    $split = ['fare' => '301.01', 'booker_rode' => true, 'rider_ids' => [$friend->id]];

    $this->actingAs($booker)->patch($route, [...$details, ...$split])
        ->assertSessionHasErrors(['fare' => 'Undo recorded payments before changing the fare or riders.']);
    expect($ride->refresh()->fare_centavos)->toBe(50_000);

    $this->patch($route, $details)->assertRedirect();
    expect($ride->refresh()->destination)->toBe('Manila');
    expect($share->refresh()->paid_at)->not->toBeNull();

    $this->patch(route('barkadas.outings.rides.shares.update', [$group, $outing, $ride, $share]), ['paid' => false])
        ->assertRedirect();
    $this->patch($route, [...$details, ...$split])->assertRedirect();

    expect($ride->refresh()->fare_centavos)->toBe(30_101);
    expect($ride->shares()->pluck('amount_centavos')->all())->toBe([15_051, 15_050]);
});
