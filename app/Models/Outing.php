<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\OutingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property CarbonImmutable $outing_date
 * @property-read int $rides_count
 */
#[Fillable(['barkada_id', 'name', 'outing_date'])]
class Outing extends Model
{
    /** @use HasFactory<OutingFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['outing_date' => 'immutable_date'];
    }

    /** @return BelongsTo<Barkada, $this> */
    public function barkada(): BelongsTo
    {
        return $this->belongsTo(Barkada::class);
    }

    /** @return HasMany<Ride, $this> */
    public function rides(): HasMany
    {
        return $this->hasMany(Ride::class);
    }
}
