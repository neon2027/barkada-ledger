<?php

namespace Database\Factories;

use App\Models\Ride;
use App\Models\RideShare;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<RideShare> */
class RideShareFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'ride_id' => Ride::factory(),
            'user_id' => fn (array $attributes): int => (int) Ride::query()->whereKey($attributes['ride_id'])->value('booker_id'),
            'amount_centavos' => fn (array $attributes): int => (int) Ride::query()->whereKey($attributes['ride_id'])->value('fare_centavos'),
            'is_booker_share' => true,
        ];
    }
}
