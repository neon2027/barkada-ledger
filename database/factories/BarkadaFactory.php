<?php

namespace Database\Factories;

use App\Models\Barkada;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Barkada> */
class BarkadaFactory extends Factory
{
    public function configure(): static
    {
        return $this->afterCreating(function (Barkada $barkada): void {
            $barkada->members()->syncWithoutDetaching([$barkada->owner_id]);
        });
    }

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'owner_id' => User::factory(),
            'name' => fake()->words(2, true),
            ...Barkada::newInviteCode(),
        ];
    }
}
