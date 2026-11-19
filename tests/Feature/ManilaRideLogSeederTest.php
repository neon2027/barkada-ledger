<?php

use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\User;
use App\RideProvider;
use Database\Seeders\ManilaRideLogSeeder;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Inertia\Testing\AssertableInertia as Assert;

test('the Manila log imports both days into a separate Barkada with the recorded fares and ride times', function () {
    $kel = User::factory()->create(['name' => 'Exequiel Lustan']);
    $jeff = User::factory()->create(['name' => 'Jefferson Clemente']);
    $existing = Barkada::factory()->create(['name' => 'ValoTech', 'owner_id' => $kel->id]);
    $existing->members()->attach($jeff);
    $existingOuting = Outing::factory()->for($existing)->create();
    Ride::factory()->for($existingOuting)->create();

    $this->seed(ManilaRideLogSeeder::class);

    $group = Barkada::query()->where('name', ManilaRideLogSeeder::BARKADA_NAME)->sole();
    $rides = Ride::query()->whereRelation('outing', 'barkada_id', $group->id)->with('shares')->get();
    expect($group->owner_id)->toBe($kel->id);
    expect($group->members()->count())->toBe(9);
    expect($group->hasMember($jeff))->toBeTrue();
    expect($group->outings()->orderBy('outing_date')->get()->mapWithKeys(fn (Outing $outing) => [
        $outing->outing_date->toDateString() => $outing->rides()->count(),
    ])->all())->toBe(['2026-11-14' => 10, '2026-11-15' => 8]);
    expect($rides->sum('fare_centavos'))->toBe(653_052);
    expect($rides->where('provider', RideProvider::Grab)->sum('fare_centavos'))->toBe(444_500);
    expect($rides->where('provider', RideProvider::GreenGsm)->sum('fare_centavos'))->toBe(208_552);
    expect($rides->sum(fn (Ride $ride) => $ride->shares->count()))->toBe(73);
    expect($rides->every(fn (Ride $ride) => $ride->shares->sum('amount_centavos') === $ride->fare_centavos))->toBeTrue();
    expect($rides->every(fn (Ride $ride) => $ride->shares->whereNotNull('paid_at')->isEmpty()))->toBeTrue();
    expect($group->members()->where('email', 'like', '%@example.invalid')->whereNull('email_verified_at')->count())->toBe(7);
    expect($existingOuting->rides()->count())->toBe(1);

    $firstRide = $rides->firstWhere('import_key', 'manila-2026-11:grab-01');
    expect($firstRide->booker_id)->toBe($jeff->id);
    expect($firstRide->pickup)->toBe('81 Newport Blvd');
    expect($firstRide->destination)->toBe('Natl. Museum of Fine Arts');
    expect($firstRide->shares->load('user')->map(fn ($share) => $share->user->name)->all())
        ->toBe(['Jefferson Clemente', 'Joshua', 'Kenneth', 'Ian']);
    expect($firstRide->shares->pluck('amount_centavos')->all())->toBe([8325, 8325, 8325, 8325]);

    $greenGsm = $rides->firstWhere('import_key', 'manila-2026-11:green-gsm-02');
    expect($greenGsm->shares->pluck('amount_centavos')->all())->toBe([9101, 9101, 9100, 9100]);

    $this->actingAs($kel)->get(route('barkadas.outings.show', [$group, $firstRide->outing]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('rides', 10)
            ->where('rides.0.ride_at', '2026-11-14T01:26:00+00:00'));
});

test('reimporting the ride log preserves existing settlement records', function () {
    User::factory()->create(['name' => 'Exequiel Lustan']);
    User::factory()->create(['name' => 'Jefferson Clemente']);
    $this->seed(ManilaRideLogSeeder::class);
    $ride = Ride::query()->where('import_key', 'manila-2026-11:grab-01')->sole();
    $share = $ride->shares()->where('is_booker_share', false)->firstOrFail();
    $share->update(['paid_at' => '2026-11-19 06:10:00']);

    $this->seed(ManilaRideLogSeeder::class);

    $this->assertDatabaseCount('barkadas', 1);
    $this->assertDatabaseCount('users', 9);
    $this->assertDatabaseCount('rides', 18);
    expect($share->refresh()->paid_at?->toDateTimeString())->toBe('2026-11-19 06:10:00');
});

test('a missing real booker stops the import before it creates a group or placeholders', function () {
    User::factory()->create(['name' => 'Exequiel Lustan']);

    expect(fn () => $this->seed(ManilaRideLogSeeder::class))->toThrow(ModelNotFoundException::class);

    $this->assertDatabaseCount('users', 1);
    $this->assertDatabaseEmpty('barkadas');
    $this->assertDatabaseEmpty('rides');
});
