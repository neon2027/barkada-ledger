<?php

namespace App\Actions;

use App\Http\Requests\RidePinsRequest;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\RideShare;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/** @phpstan-import-type RidePins from RidePinsRequest */
class SaveRide
{
    public function __construct(private LookupDrivingRoute $lookupDrivingRoute) {}

    /**
     * @param  array{provider: string, provider_name?: ?string, pickup: string, destination: string, fare_centavos: ?int, booker_rode: bool, rider_ids: list<int>, pins?: RidePins|null}  $data
     */
    public function handle(Outing $outing, User $booker, array $data, ?Ride $ride = null): Ride
    {
        $details = [
            'provider' => $data['provider'],
            'provider_name' => $data['provider_name'] ?? null,
            'pickup' => $data['pickup'],
            'destination' => $data['destination'],
        ];

        if (array_key_exists('pins', $data)) {
            $pins = $data['pins'];
            $previous = $ride?->route_map;
            $route = $pins !== null && $previous !== null &&
                $previous['pickup'] == $pins['pickup'] && $previous['destination'] == $pins['destination']
                ? $previous['route']
                : null;
            $details['route_map'] = $pins === null
                ? null
                : [...$pins, 'route' => $route ?? $this->lookupDrivingRoute->handle($pins)];
        }

        return DB::transaction(function () use ($outing, $booker, $data, $details, $ride): Ride {
            $barkada = $outing->barkada()->lockForUpdate()->firstOrFail();
            Gate::forUser($booker)->authorize('view', $barkada);

            $fare = $data['fare_centavos'];
            if ($ride !== null) {
                $ride = $outing->rides()->lockForUpdate()->findOrFail($ride->id);
                Gate::forUser($booker)->authorize('update', $ride);

                if ($fare === null) {
                    $ride->update($details);

                    return $ride;
                }
            }

            if ($fare === null || $fare < 1) {
                throw ValidationException::withMessages(['fare' => 'Enter a fare greater than ₱0.']);
            }

            $riderIds = $data['rider_ids'];
            if (in_array($booker->id, $riderIds, true) ||
                $barkada->members()->whereKey($riderIds)->count() !== count($riderIds)) {
                throw ValidationException::withMessages(['rider_ids' => 'Select riders from this Barkada. Use the booker checkbox to include yourself.']);
            }

            if ($data['booker_rode']) {
                $riderIds[] = $booker->id;
            }

            if ($riderIds === []) {
                throw ValidationException::withMessages(['rider_ids' => 'Select at least one rider.']);
            }

            sort($riderIds, SORT_NUMERIC);

            if ($ride !== null) {
                $shares = $ride->shares()->get();
                $currentRiderIds = $shares->pluck('user_id')->sort()->values()->all();
                if ($fare === $ride->fare_centavos && $riderIds === $currentRiderIds) {
                    $ride->update($details);

                    return $ride;
                }

                if (! $ride->splitCanBeChanged($shares)) {
                    throw ValidationException::withMessages([
                        'fare' => match (true) {
                            $shares->contains('user_id', null) => 'This split includes a former member and is kept for the trip record.',
                            $shares->contains(fn (RideShare $share): bool => $share->offset_centavos > 0) => 'This split has an offset and is kept for the trip record.',
                            default => 'Undo recorded payments before changing the fare or riders.',
                        },
                    ]);
                }

                $ride->update([...$details, 'fare_centavos' => $fare]);
                $ride->shares()->delete();
            } else {
                $ride = $outing->rides()->create([
                    ...$details,
                    'booker_id' => $booker->id,
                    'fare_centavos' => $fare,
                ]);
            }

            $baseShare = intdiv($fare, count($riderIds));
            $remainder = $fare % count($riderIds);
            $ride->shares()->createMany(array_map(
                fn (int $riderId, int $position): array => [
                    'user_id' => $riderId,
                    'amount_centavos' => $baseShare + (int) ($position < $remainder),
                    'is_booker_share' => $riderId === $booker->id,
                ],
                $riderIds,
                array_keys($riderIds),
            ));

            return $ride;
        }, attempts: 3);
    }
}
