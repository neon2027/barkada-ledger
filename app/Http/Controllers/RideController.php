<?php

namespace App\Http\Controllers;

use App\Actions\LookupDrivingRoute;
use App\Actions\SaveRide;
use App\Http\Requests\RidePinsRequest;
use App\Http\Requests\SaveRideRequest;
use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class RideController extends Controller
{
    public function preview(RidePinsRequest $request, Barkada $barkada, LookupDrivingRoute $lookupDrivingRoute): JsonResponse
    {
        $pins = $request->pins();
        abort_if($pins === null, 422);

        return response()->json(['route' => $lookupDrivingRoute->handle($pins)]);
    }

    public function store(SaveRideRequest $request, Barkada $barkada, Outing $outing, SaveRide $saveRide): RedirectResponse
    {
        $saveRide->handle($outing, $request->user(), $request->rideData());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Ride added.']);

        return to_route('barkadas.outings.show', [$barkada, $outing]);
    }

    public function update(SaveRideRequest $request, Barkada $barkada, Outing $outing, Ride $ride, SaveRide $saveRide): RedirectResponse
    {
        $saveRide->handle($outing, $request->user(), $request->rideData(), $ride);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Ride updated.']);

        return to_route('barkadas.outings.show', [$barkada, $outing]);
    }
}
