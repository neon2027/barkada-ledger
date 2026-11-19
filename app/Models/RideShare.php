<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Database\Factories\RideShareFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property CarbonImmutable|null $paid_at
 */
#[Fillable(['ride_id', 'user_id', 'amount_centavos', 'is_booker_share', 'paid_at'])]
class RideShare extends Model
{
    /** @use HasFactory<RideShareFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'is_booker_share' => 'boolean',
            'paid_at' => 'immutable_datetime',
            'offset_centavos' => 'integer',
        ];
    }

    /** @return BelongsTo<Ride, $this> */
    public function ride(): BelongsTo
    {
        return $this->belongsTo(Ride::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @param Builder<self> $query */
    #[Scope]
    protected function pending(Builder $query): void
    {
        $query->where('is_booker_share', false)
            ->whereColumn('amount_centavos', '>', 'offset_centavos')
            ->whereNull('paid_at')
            ->whereNotNull('user_id');
    }

    /** @param Builder<self> $query */
    #[Scope]
    protected function involving(Builder $query, User $user): void
    {
        $query->where(fn (Builder $shares) => $shares->where('user_id', $user->id)->orWhereRelation('ride', 'booker_id', $user->id));
    }

    public function outstandingCentavos(): int
    {
        return $this->paid_at === null ? $this->amount_centavos - $this->offset_centavos : 0;
    }

    public function canRecordPayment(): bool
    {
        return ! $this->is_booker_share && $this->user_id !== null && $this->amount_centavos > $this->offset_centavos;
    }
}
