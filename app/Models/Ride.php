<?php

namespace App\Models;

use App\Actions\LookupDrivingRoute;
use App\RideProvider;
use Carbon\CarbonImmutable;
use Database\Factories\RideFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;

/**
 * @phpstan-import-type RouteMap from LookupDrivingRoute
 *
 * @property RideProvider $provider
 * @property RouteMap|null $route_map
 * @property CarbonImmutable|null $ride_at
 */
#[Fillable(['outing_id', 'booker_id', 'provider', 'provider_name', 'pickup', 'destination', 'fare_centavos', 'route_map'])]
class Ride extends Model
{
    /** @use HasFactory<RideFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'provider' => RideProvider::class,
            'route_map' => 'array',
            'ride_at' => 'immutable_datetime',
        ];
    }

    /** @return BelongsTo<Outing, $this> */
    public function outing(): BelongsTo
    {
        return $this->belongsTo(Outing::class);
    }

    /** @return BelongsTo<User, $this> */
    public function booker(): BelongsTo
    {
        return $this->belongsTo(User::class, 'booker_id');
    }

    /** @return HasMany<RideShare, $this> */
    public function shares(): HasMany
    {
        return $this->hasMany(RideShare::class)->orderBy('id');
    }

    /** @param Collection<int, RideShare> $shares */
    public function splitCanBeChanged(Collection $shares): bool
    {
        return $shares->every(fn (RideShare $share): bool => $share->paid_at === null && $share->offset_centavos === 0 && $share->user_id !== null);
    }
}
