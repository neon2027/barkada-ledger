<?php

use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\RideShare;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function reciprocalRideShares(): array
{
    [$ana, $jeff, $other] = User::factory()->count(3)->create()->all();
    $group = Barkada::factory()->create(['owner_id' => $ana->id]);
    $group->members()->attach([$jeff->id, $other->id]);
    $outing = Outing::factory()->for($group)->create();
    $earlierOuting = Outing::factory()->for($group)->create();
    $anaRide = Ride::factory()->for($outing)->create(['booker_id' => $ana->id, 'fare_centavos' => 33_300]);
    $jeffRide = Ride::factory()->for($earlierOuting)->create(['booker_id' => $jeff->id, 'fare_centavos' => 71_200]);
    $jeffShare = RideShare::factory()->for($anaRide)->create([
        'user_id' => $jeff->id, 'amount_centavos' => 16_650, 'is_booker_share' => false,
    ]);
    $anaShare = RideShare::factory()->for($jeffRide)->create([
        'user_id' => $ana->id, 'amount_centavos' => 35_600, 'is_booker_share' => false,
    ]);

    return [$ana, $jeff, $other, $group, $outing, $earlierOuting, $anaRide, $jeffRide, $jeffShare, $anaShare];
}

test('either participant can offset reciprocal shares across outings in their Barkada', function (bool $startAsBooker) {
    [$ana, $jeff, , $group, $outing, $earlierOuting, $anaRide, $jeffRide, $jeffShare, $anaShare] = reciprocalRideShares();
    $actor = $startAsBooker ? $ana : $jeff;
    $source = route('barkadas.outings.rides.shares.offset', [$group, $outing, $anaRide, $jeffShare]);

    $this->actingAs($actor)->get(route('barkadas.outings.show', [$group, $outing]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('offset_candidates', 2)
            ->where('offset_candidates.0.id', $anaShare->id));
    $this->post($source, ['other_share_id' => $anaShare->id, 'expected_centavos' => 16_650])
        ->assertRedirectToRoute('barkadas.outings.show', [$group, $outing]);

    $this->assertDatabaseHas('ride_payment_offsets', [
        'first_share_id' => $jeffShare->id, 'second_share_id' => $anaShare->id,
        'amount_centavos' => 16_650, 'applied_by' => $actor->id,
    ]);
    expect($jeffShare->refresh()->outstandingCentavos())->toBe(0);
    expect($jeffShare->paid_at)->toBeNull();
    expect($anaShare->refresh()->outstandingCentavos())->toBe(18_950);

    $this->actingAs($ana)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('balances.you_owe_centavos', 18_950)
        ->where('balances.to_collect_centavos', 0)
        ->where('collected_payments', ['count' => 0, 'total_centavos' => 0])
        ->has('payments.items', 1)
        ->where('payments.items.0.amount_centavos', 18_950));
    $this->actingAs($jeff)->get(route('barkadas.outings.show', [$group, $earlierOuting]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('rides.0.can_change_split', false)
            ->where('rides.0.shares.0.offset_centavos', 16_650)
            ->where('rides.0.shares.0.outstanding_centavos', 18_950));

    $this->post($source, ['other_share_id' => $anaShare->id, 'expected_centavos' => 16_650])
        ->assertSessionHasErrors('expected_centavos');
    $this->assertDatabaseCount('ride_payment_offsets', 1);
})->with(['booker applies the offset' => true, 'rider applies the offset' => false]);

test('manual payment and undo change only the remaining portion of an offset share', function () {
    [$ana, $jeff, , $group, $outing, $earlierOuting, $anaRide, $jeffRide, $jeffShare, $anaShare] = reciprocalRideShares();
    $this->actingAs($ana)->post(
        route('barkadas.outings.rides.shares.offset', [$group, $outing, $anaRide, $jeffShare]),
        ['other_share_id' => $anaShare->id, 'expected_centavos' => 16_650],
    )->assertRedirect();
    $remaining = route('barkadas.outings.rides.shares.update', [$group, $earlierOuting, $jeffRide, $anaShare]);

    $this->patch(route('barkadas.outings.rides.update', [$group, $outing, $anaRide]), [
        'provider' => 'Grab',
        'pickup' => 'Glorietta',
        'destination' => 'Poblacion',
        'fare' => '450.00',
        'booker_rode' => false,
        'rider_ids' => [$jeff->id],
    ])->assertSessionHasErrors(['fare' => 'This split has an offset and is kept for the trip record.']);

    $this->patch(route('barkadas.outings.rides.shares.update', [$group, $outing, $anaRide, $jeffShare]), ['paid' => true])
        ->assertSessionHasErrors('paid');
    $this->actingAs($jeff)->patch($remaining, ['paid' => true, 'expected_centavos' => 35_600])
        ->assertSessionHasErrors('paid');
    $this->patch($remaining, ['paid' => true, 'expected_centavos' => 18_950])->assertRedirect();
    expect($anaShare->refresh()->outstandingCentavos())->toBe(0);
    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('collected_payments', ['count' => 1, 'total_centavos' => 18_950]));

    $this->patch($remaining, ['paid' => false])->assertRedirect();
    expect($anaShare->refresh()->outstandingCentavos())->toBe(18_950);
    expect($anaShare->offset_centavos)->toBe(16_650);
});

test('two shares owed in the same direction cannot be offset', function () {
    [$ana, $jeff, , $group, $outing, $earlierOuting, $anaRide, , $jeffShare] = reciprocalRideShares();
    $secondRide = Ride::factory()->for($earlierOuting)->create(['booker_id' => $ana->id]);
    $secondShare = RideShare::factory()->for($secondRide)->create([
        'user_id' => $jeff->id, 'amount_centavos' => 20_000, 'is_booker_share' => false,
    ]);

    $this->actingAs($jeff)->post(route('barkadas.outings.rides.shares.offset', [$group, $outing, $anaRide, $jeffShare]), [
        'other_share_id' => $secondShare->id, 'expected_centavos' => 16_650,
    ])->assertSessionHasErrors('other_share_id');

    $this->assertDatabaseEmpty('ride_payment_offsets');
});

test('offsets reject an unrelated member, another group, and a changed amount', function () {
    [$ana, $jeff, $other, $group, $outing, , $anaRide, , $jeffShare, $anaShare] = reciprocalRideShares();
    $secondGroup = Barkada::factory()->create(['owner_id' => $jeff->id]);
    $secondGroup->members()->attach($ana);
    $secondOuting = Outing::factory()->for($secondGroup)->create();
    $otherRide = Ride::factory()->for($secondOuting)->create(['booker_id' => $jeff->id]);
    $outsideShare = RideShare::factory()->for($otherRide)->create([
        'user_id' => $ana->id, 'amount_centavos' => 35_600, 'is_booker_share' => false,
    ]);
    $url = route('barkadas.outings.rides.shares.offset', [$group, $outing, $anaRide, $jeffShare]);

    $this->actingAs($other)->post($url, ['other_share_id' => $anaShare->id, 'expected_centavos' => 16_650])
        ->assertForbidden();
    $this->actingAs($ana)->post($url, ['other_share_id' => $outsideShare->id, 'expected_centavos' => 16_650])
        ->assertNotFound();
    $this->post($url, ['other_share_id' => $anaShare->id, 'expected_centavos' => 100])
        ->assertSessionHasErrors('expected_centavos');

    $this->assertDatabaseEmpty('ride_payment_offsets');
    expect($anaShare->refresh()->outstandingCentavos())->toBe(35_600);
    expect($jeffShare->refresh()->outstandingCentavos())->toBe(16_650);
});

test('the Barkada walkthrough is available to verified users', function () {
    $this->actingAs(User::factory()->create())->get(route('guide'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('guide'));
});
