<?php

namespace Database\Seeders;

use App\Actions\SaveRide;
use App\Models\Barkada;
use App\Models\User;
use App\RideProvider;
use Illuminate\Database\Seeder;
use LogicException;

class BarkadaDemoSeeder extends Seeder
{
    public function run(SaveRide $saveRide): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new LogicException('Barkada demo accounts are only for local or testing environments.');
        }

        $ana = $this->member('Ana Reyes', 'ana@example.test');

        if ($ana->barkadas()->where('name', 'Weekend Crew')->exists()) {
            return;
        }

        $miguel = $this->member('Miguel Santos', 'miguel@example.test');
        $bea = $this->member('Bea Cruz', 'bea@example.test');
        $javi = $this->member('Javi Garcia', 'javi@example.test');
        $lia = $this->member('Lia Dizon', 'lia@example.test');

        $group = Barkada::query()->create([
            'name' => 'Weekend Crew',
            'owner_id' => $ana->id,
            ...Barkada::newInviteCode(),
        ]);
        $group->members()->attach([$ana->id, $miguel->id, $bea->id, $javi->id, $lia->id]);
        $outing = $group->outings()->create([
            'name' => 'Dinner in Poblacion',
            'outing_date' => now('Asia/Manila')->subDay()->toDateString(),
        ]);

        $ride = $saveRide->handle($outing, $ana, [
            'provider' => RideProvider::Grab->value,
            'pickup' => 'Glorietta, Makati',
            'destination' => 'Poblacion, Makati',
            'fare_centavos' => 50_000,
            'booker_rode' => true,
            'rider_ids' => [$bea->id, $javi->id],
        ]);
        $ride->shares()->where('user_id', $bea->id)->update(['paid_at' => now()->subHour()]);

        $saveRide->handle($outing, $miguel, [
            'provider' => RideProvider::GreenGsm->value,
            'pickup' => 'BGC High Street',
            'destination' => 'Poblacion, Makati',
            'fare_centavos' => 38_500,
            'booker_rode' => true,
            'rider_ids' => [$lia->id],
        ]);
    }

    private function member(string $name, string $email): User
    {
        return User::query()->where('email', $email)->first()
            ?? User::factory()->create(['name' => $name, 'email' => $email]);
    }
}
