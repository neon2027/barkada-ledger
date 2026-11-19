<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreOutingRequest;
use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\RideShare;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class OutingController extends Controller
{
    public function store(StoreOutingRequest $request, Barkada $barkada): RedirectResponse
    {
        $outing = DB::transaction(function () use ($request, $barkada): Outing {
            $barkada->refreshForUpdate();
            Gate::authorize('view', $barkada);

            return $barkada->outings()->create($request->validated());
        });

        return to_route('barkadas.outings.show', [$barkada, $outing]);
    }

    public function show(Request $request, Barkada $barkada, Outing $outing): Response
    {
        $rides = $outing->rides()
            ->with(['booker:id,name', 'shares.user:id,name'])
            ->orderBy('id')
            ->get();
        $viewer = $request->user();
        $offsetCandidates = RideShare::query()->pending()->involving($viewer)
            ->whereRelation('ride.outing', 'barkada_id', $barkada->id)
            ->whereRelation('ride', 'booker_id', '!=', null)
            ->with('ride.outing')
            ->orderByDesc('id')
            ->get()
            ->toBase()
            ->map(fn (RideShare $share): array => [
                'id' => $share->id,
                'rider_id' => $share->user_id,
                'booker_id' => $share->ride?->booker_id,
                'outing_name' => $share->ride?->outing?->name,
                'outing_date' => $share->ride?->outing?->outing_date->toDateString(),
                'pickup' => $share->ride?->pickup,
                'destination' => $share->ride?->destination,
                'outstanding_centavos' => $share->outstandingCentavos(),
            ]);

        return Inertia::render('barkadas/outings/show', [
            'offset_candidates' => $offsetCandidates,
            'map_tile_url' => config()->string('services.barkada.tile_url'),
            'barkada' => $barkada->only(['id', 'name']),
            'outing' => [
                'id' => $outing->id,
                'name' => $outing->name,
                'date' => $outing->outing_date->toDateString(),
            ],
            'members' => $barkada->members()->orderBy('name')->orderBy('users.id')->get(['users.id', 'name'])->map->only(['id', 'name']),
            'rides' => $rides->toBase()->map(fn (Ride $ride): array => [
                'id' => $ride->id,
                'provider' => $ride->provider->value,
                'provider_name' => $ride->provider_name,
                'ride_at' => $ride->ride_at?->toIso8601String(),
                'pickup' => $ride->pickup,
                'destination' => $ride->destination,
                'route_map' => $ride->route_map,
                'fare_centavos' => $ride->fare_centavos,
                'booker' => $ride->booker?->only(['id', 'name']),
                'can_manage' => $viewer->can('update', $ride),
                'can_change_split' => $ride->splitCanBeChanged($ride->shares),
                'shares' => $ride->shares->toBase()->map(fn (RideShare $share): array => [
                    'id' => $share->id,
                    'rider' => $share->user?->only(['id', 'name']),
                    'amount_centavos' => $share->amount_centavos,
                    'is_booker_share' => $share->is_booker_share,
                    'paid_at' => $share->paid_at?->toIso8601String(),
                    'offset_centavos' => $share->offset_centavos,
                    'outstanding_centavos' => $share->outstandingCentavos(),
                    'can_record_payment' => $share->canRecordPayment(),
                ]),
            ]),
        ]);
    }
}
