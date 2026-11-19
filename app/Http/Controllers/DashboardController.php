<?php

namespace App\Http\Controllers;

use App\Models\RideShare;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $inviteCode = $request->query('invite_code');
        $groups = $user->barkadas()->select(['barkadas.id', 'name', 'owner_id'])
            ->withCount('members')->orderBy('name')->orderBy('barkadas.id')->get();
        $visibleShares = RideShare::query()
            ->whereHas('ride.outing.barkada.members', fn (Builder $members) => $members->whereKey($user->id));
        $pending = (clone $visibleShares)->pending()
            ->whereHas('ride', fn (Builder $rides) => $rides->whereNotNull('booker_id'));

        $outstanding = DB::raw('amount_centavos - offset_centavos');
        $youOwe = (clone $pending)->where('user_id', $user->id)->sum($outstanding);
        $toCollect = (clone $pending)->whereRelation('ride', 'booker_id', $user->id)->sum($outstanding);
        $collected = $visibleShares->whereRelation('ride', 'booker_id', $user->id)
            ->where('is_booker_share', false)
            ->whereNotNull('paid_at')
            ->whereColumn('amount_centavos', '>', 'offset_centavos')
            ->selectRaw('count(*) as payment_count, coalesce(sum(amount_centavos - offset_centavos), 0) as total_centavos')
            ->toBase()
            ->first();

        $payments = $pending
            ->involving($user)
            ->with(['user:id,name', 'ride.booker:id,name', 'ride.outing.barkada:id,name'])
            ->orderByDesc('id')
            ->simplePaginate(12);

        return Inertia::render('dashboard', [
            'invite_code' => is_string($inviteCode) && preg_match('/\A[A-Za-z0-9]{16}\z/', $inviteCode) === 1
                ? strtoupper($inviteCode)
                : null,
            'barkadas' => $groups->map->only(['id', 'name', 'owner_id', 'members_count']),
            'balances' => ['you_owe_centavos' => (int) $youOwe, 'to_collect_centavos' => (int) $toCollect],
            'collected_payments' => [
                'count' => (int) $collected->payment_count,
                'total_centavos' => (int) $collected->total_centavos,
            ],
            'payments' => [
                'items' => $payments->getCollection()->toBase()->map(function (RideShare $share) use ($user): array {
                    $ride = $share->ride;
                    $outing = $ride?->outing;
                    $isOwed = $ride?->booker_id === $user->id;

                    return [
                        'id' => $share->id,
                        'amount_centavos' => $share->outstandingCentavos(),
                        'is_owed' => $isOwed,
                        'friend_name' => $isOwed ? $share->user?->name : $ride?->booker?->name,
                        'ride_id' => $ride?->id,
                        'provider' => $ride?->provider->value,
                        'provider_name' => $ride?->provider_name,
                        'outing_id' => $outing?->id,
                        'outing_name' => $outing?->name,
                        'barkada_id' => $outing?->barkada_id,
                        'barkada_name' => $outing?->barkada?->name,
                    ];
                }),
                'page' => $payments->currentPage(),
                'has_more' => $payments->hasMorePages(),
            ],
        ]);
    }
}
