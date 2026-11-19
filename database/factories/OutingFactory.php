<?php

namespace Database\Factories;

use App\Models\Barkada;
use App\Models\Outing;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Outing> */
class OutingFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'barkada_id' => Barkada::factory(),
            'name' => fake()->words(3, true),
            'outing_date' => fake()->date(),
        ];
    }
}
