<?php

namespace App\Actions;

use App\Models\Barkada;
use App\Models\RideShare;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class ApplyRideOffset
{
    public function handle(Barkada $barkada, User $actor, RideShare $share, int $otherShareId, int $expectedCentavos): int
    {
        return DB::transaction(function () use ($barkada, $actor, $share, $otherShareId, $expectedCentavos): int {
            $barkada->refreshForUpdate();
            Gate::forUser($actor)->authorize('view', $barkada);

            $shares = RideShare::query()
                ->whereRelation('ride.outing', 'barkada_id', $barkada->id)
                ->whereKey([$share->id, $otherShareId])
                ->with('ride:id,booker_id')
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $first = $shares->get($share->id);
            $second = $shares->get($otherShareId);
            abort_if($first === null || $second === null, 404);

            $firstBooker = $first->ride?->booker_id;
            $secondBooker = $second->ride?->booker_id;
            abort_unless($actor->id === $first->user_id || $actor->id === $firstBooker, 403);

            if ($first->id === $second->id || $first->is_booker_share || $second->is_booker_share ||
                $firstBooker === null || $secondBooker === null ||
                $firstBooker !== $second->user_id || $secondBooker !== $first->user_id ||
                $firstBooker === $secondBooker) {
                throw ValidationException::withMessages(['other_share_id' => 'Choose a share owed in the opposite direction between the same two friends.']);
            }

            $offset = min($first->outstandingCentavos(), $second->outstandingCentavos());
            if ($offset <= 0 || $offset !== $expectedCentavos) {
                throw ValidationException::withMessages(['expected_centavos' => 'The balances changed. Review the current amounts before offsetting them.']);
            }

            $first->increment('offset_centavos', $offset);
            $second->increment('offset_centavos', $offset);

            DB::table('ride_payment_offsets')->insert([
                'first_share_id' => min($first->id, $second->id),
                'second_share_id' => max($first->id, $second->id),
                'applied_by' => $actor->id,
                'amount_centavos' => $offset,
                'created_at' => now(),
            ]);

            return $offset;
        }, attempts: 3);
    }
}
