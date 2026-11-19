<?php

namespace Database\Seeders;

use App\Actions\SaveRide;
use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\User;
use App\RideProvider;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use LogicException;

class ManilaRideLogSeeder extends Seeder
{
    public const BARKADA_NAME = 'Manila Ride Log · November 2026';

    private const IMPORT_PREFIX = 'manila-2026-11:';

    private const EXISTING_MEMBERS = [
        'Kel' => 'Exequiel Lustan',
        'Jeff' => 'Jefferson Clemente',
    ];

    private const PLACEHOLDERS = ['Joshua', 'Kenneth', 'Ian', 'Justine', 'Alex', 'Russ', 'Marc'];

    private const OUTINGS = [
        '2026-11-14' => 'Manila rides · 14 November',
        '2026-11-15' => 'Manila rides · 15 November',
    ];

    /** @var array<string, array{local_time: string, provider: RideProvider, pickup: string, destination: string, fare_centavos: int, booker: string, companions: list<string>}> */
    private const RIDES = [
        'grab-01' => [
            'local_time' => '2026-11-14 09:26',
            'provider' => RideProvider::Grab,
            'pickup' => '81 Newport Blvd',
            'destination' => 'Natl. Museum of Fine Arts',
            'fare_centavos' => 33_300,
            'booker' => 'Jeff',
            'companions' => ['Joshua', 'Kenneth', 'Ian'],
        ],
        'grab-02' => [
            'local_time' => '2026-11-14 09:26',
            'provider' => RideProvider::Grab,
            'pickup' => '81 Newport Blvd',
            'destination' => 'Natl. Museum of Fine Arts',
            'fare_centavos' => 33_300,
            'booker' => 'Kel',
            'companions' => ['Justine', 'Alex', 'Russ'],
        ],
        'grab-03' => [
            'local_time' => '2026-11-14 11:25',
            'provider' => RideProvider::Grab,
            'pickup' => 'Natl. Museum of Fine Arts',
            'destination' => 'SM City Manila',
            'fare_centavos' => 12_300,
            'booker' => 'Jeff',
            'companions' => ['Joshua', 'Kenneth', 'Ian'],
        ],
        'grab-04' => [
            'local_time' => '2026-11-14 11:25',
            'provider' => RideProvider::Grab,
            'pickup' => 'Natl. Museum of Fine Arts',
            'destination' => 'SM City Manila',
            'fare_centavos' => 12_300,
            'booker' => 'Kel',
            'companions' => ['Justine', 'Alex', 'Russ'],
        ],
        'grab-05' => [
            'local_time' => '2026-11-14 13:01',
            'provider' => RideProvider::Grab,
            'pickup' => 'SM City Manila',
            'destination' => 'San Agustin Church Intramuros',
            'fare_centavos' => 17_900,
            'booker' => 'Kel',
            'companions' => ['Jeff', 'Kenneth', 'Ian'],
        ],
        'grab-06' => [
            'local_time' => '2026-11-14 13:25',
            'provider' => RideProvider::Grab,
            'pickup' => 'SM City Manila',
            'destination' => 'San Agustin Church Intramuros',
            'fare_centavos' => 17_900,
            'booker' => 'Justine',
            'companions' => ['Russ', 'Joshua', 'Alex'],
        ],
        'grab-07' => [
            'local_time' => '2026-11-14 15:34',
            'provider' => RideProvider::Grab,
            'pickup' => 'Intramuros',
            'destination' => '81 Newport Blvd',
            'fare_centavos' => 75_900,
            'booker' => 'Jeff',
            'companions' => ['Kel', 'Kenneth', 'Ian'],
        ],
        'grab-08' => [
            'local_time' => '2026-11-14 15:34',
            'provider' => RideProvider::Grab,
            'pickup' => 'Intramuros',
            'destination' => '81 Newport Blvd',
            'fare_centavos' => 60_000,
            'booker' => 'Alex',
            'companions' => ['Justine', 'Russ', 'Joshua'],
        ],
        'grab-09' => [
            'local_time' => '2026-11-15 14:00',
            'provider' => RideProvider::Grab,
            'pickup' => 'BGC Highstreet',
            'destination' => '81 Newport Blvd',
            'fare_centavos' => 31_200,
            'booker' => 'Marc',
            'companions' => ['Jeff', 'Joshua', 'Russ', 'Ian'],
        ],
        'grab-10' => [
            'local_time' => '2026-11-15 11:56',
            'provider' => RideProvider::Grab,
            'pickup' => '81 Newport Blvd',
            'destination' => 'Chuan Kee Turo Turo - Ongpin Street',
            'fare_centavos' => 52_000,
            'booker' => 'Kel',
            'companions' => ['Jeff', 'Kenneth', 'Ian'],
        ],
        'grab-11' => [
            'local_time' => '2026-11-15 23:05',
            'provider' => RideProvider::Grab,
            'pickup' => 'J.W. Diokno Blvd',
            'destination' => '81 Newport Blvd',
            'fare_centavos' => 49_700,
            'booker' => 'Kel',
            'companions' => ['Alex', 'Jeff', 'Kenneth'],
        ],
        'grab-12' => [
            'local_time' => '2026-11-15 23:05',
            'provider' => RideProvider::Grab,
            'pickup' => 'J.W. Diokno Blvd',
            'destination' => '81 Newport Blvd',
            'fare_centavos' => 48_700,
            'booker' => 'Justine',
            'companions' => ['Russ', 'Joshua', 'Ian'],
        ],
        'green-gsm-01' => [
            'local_time' => '2026-11-14 17:47',
            'provider' => RideProvider::GreenGsm,
            'pickup' => '81 Newport Blvd',
            'destination' => 'The Alley by Vikings - BGC',
            'fare_centavos' => 29_400,
            'booker' => 'Justine',
            'companions' => ['Joshua', 'Alex', 'Russ'],
        ],
        'green-gsm-02' => [
            'local_time' => '2026-11-14 17:47',
            'provider' => RideProvider::GreenGsm,
            'pickup' => '81 Newport Blvd',
            'destination' => 'The Alley by Vikings - BGC',
            'fare_centavos' => 36_402,
            'booker' => 'Kel',
            'companions' => ['Jeff', 'Kenneth', 'Ian'],
        ],
        'green-gsm-03' => [
            'local_time' => '2026-11-15 12:05',
            'provider' => RideProvider::GreenGsm,
            'pickup' => '81 Newport Blvd',
            'destination' => 'Chuan Kee Turo Turo - Ongpin Street',
            'fare_centavos' => 38_250,
            'booker' => 'Justine',
            'companions' => ['Alex', 'Russ', 'Joshua'],
        ],
        'green-gsm-04' => [
            'local_time' => '2026-11-15 15:09',
            'provider' => RideProvider::GreenGsm,
            'pickup' => 'Binondo Church',
            'destination' => '81 Newport Blvd',
            'fare_centavos' => 38_600,
            'booker' => 'Justine',
            'companions' => ['Russ', 'Joshua', 'Alex'],
        ],
        'green-gsm-05' => [
            'local_time' => '2026-11-15 15:30',
            'provider' => RideProvider::GreenGsm,
            'pickup' => 'Binondo Church',
            'destination' => 'MOA Entrance',
            'fare_centavos' => 36_500,
            'booker' => 'Ian',
            'companions' => ['Kel', 'Kenneth', 'Jeff'],
        ],
        'green-gsm-06' => [
            'local_time' => '2026-11-15 16:23',
            'provider' => RideProvider::GreenGsm,
            'pickup' => '81 Newport Blvd',
            'destination' => 'MOA Entrance',
            'fare_centavos' => 29_400,
            'booker' => 'Justine',
            'companions' => ['Alex', 'Russ', 'Joshua'],
        ],
    ];

    public function run(SaveRide $saveRide): void
    {
        DB::transaction(function () use ($saveRide): void {
            $owner = User::query()->where('name', self::EXISTING_MEMBERS['Kel'])->lockForUpdate()->sole();
            $importKeys = array_map(fn (string $key): string => self::IMPORT_PREFIX.$key, array_keys(self::RIDES));
            $imported = Ride::query()->whereIn('import_key', $importKeys)->count();

            if ($imported === count(self::RIDES)) {
                $this->command?->info('The Manila ride log is already imported.');

                return;
            }

            if ($imported !== 0) {
                throw new LogicException('The Manila ride log has missing records. Review the existing import before seeding again.');
            }

            $members = [
                'Kel' => $owner,
                'Jeff' => User::query()->where('name', self::EXISTING_MEMBERS['Jeff'])->sole(),
            ];

            foreach (self::PLACEHOLDERS as $name) {
                $members[$name] = User::query()->firstOrCreate(
                    ['email' => 'manila-2026-11-'.Str::lower($name).'@example.invalid'],
                    ['name' => $name, 'password' => Str::random(64)],
                );
            }

            $group = Barkada::query()->create([
                'name' => self::BARKADA_NAME,
                'owner_id' => $owner->id,
                ...Barkada::newInviteCode(),
            ]);
            $group->members()->attach(array_map(fn (User $member): int => $member->id, array_values($members)));

            /** @var array<string, Outing> $outings */
            $outings = [];
            foreach (self::OUTINGS as $date => $name) {
                $outings[$date] = $group->outings()->create(['name' => $name, 'outing_date' => $date]);
            }

            foreach (collect(self::RIDES)->sortBy('local_time') as $key => $entry) {
                $localTime = CarbonImmutable::parse($entry['local_time'], 'Asia/Manila');
                $ride = $saveRide->handle($outings[$localTime->toDateString()], $members[$entry['booker']], [
                    'provider' => $entry['provider']->value,
                    'pickup' => $entry['pickup'],
                    'destination' => $entry['destination'],
                    'fare_centavos' => $entry['fare_centavos'],
                    'booker_rode' => true,
                    'rider_ids' => array_map(fn (string $name): int => $members[$name]->id, $entry['companions']),
                ]);
                $ride->forceFill([
                    'ride_at' => $localTime->utc(),
                    'import_key' => self::IMPORT_PREFIX.$key,
                ])->save();
            }
        }, attempts: 3);
    }
}
