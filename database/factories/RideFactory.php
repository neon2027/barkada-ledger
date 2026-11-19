<?php

namespace Database\Factories;

use App\Models\Outing;
use App\Models\Ride;
use App\RideProvider;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Ride> */
class RideFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'outing_id' => Outing::factory(),
            'booker_id' => fn (array $attributes): int => (int) Outing::query()->whereKey($attributes['outing_id'])->firstOrFail()->barkada()->value('owner_id'),
            'provider' => RideProvider::Grab,
            'pickup' => fake()->streetName(),
            'destination' => fake()->streetName(),
            'fare_centavos' => 50_000,
        ];
    }
}
