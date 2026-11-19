<?php

namespace App\Http\Controllers;

use App\Actions\ApplyRideOffset;
use App\Http\Requests\ApplyRideOffsetRequest;
use App\Http\Requests\UpdateRidePaymentRequest;
use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\RideShare;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class RidePaymentController extends Controller
{
    public function offset(ApplyRideOffsetRequest $request, Barkada $barkada, Outing $outing, Ride $ride, RideShare $share, ApplyRideOffset $applyOffset): RedirectResponse
    {
        $applyOffset->handle($barkada, $request->user(), $share, $request->integer('other_share_id'), $request->integer('expected_centavos'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Offset applied to both rides.']);

        return to_route('barkadas.outings.show', [$barkada, $outing]);
    }

    public function update(UpdateRidePaymentRequest $request, Barkada $barkada, Outing $outing, Ride $ride, RideShare $share): RedirectResponse
    {
        $paid = $request->boolean('paid');
        $expectedCentavos = $request->has('expected_centavos') ? $request->integer('expected_centavos') : null;

        DB::transaction(function () use ($barkada, $ride, $share, $paid, $expectedCentavos): void {
            $barkada->refreshForUpdate();
            Gate::authorize('view', $barkada);
            $ride->refreshForUpdate();
            Gate::authorize('update', $ride);

            $share = $ride->shares()->lockForUpdate()->findOrFail($share->id);
            if (! $share->canRecordPayment()) {
                throw ValidationException::withMessages(['paid' => 'This share does not have a reimbursement to record.']);
            }

            if ($paid && $share->paid_at === null && $expectedCentavos !== null &&
                $expectedCentavos !== $share->outstandingCentavos()) {
                throw ValidationException::withMessages(['paid' => 'The balance changed. Check the remaining amount before marking it paid.']);
            }

            $share->update(['paid_at' => $paid ? ($share->paid_at ?? now()) : null]);
        }, attempts: 3);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $paid ? 'Payment marked as paid.' : 'Payment marked as unpaid.',
        ]);

        return to_route('barkadas.outings.show', [$barkada, $outing]);
    }
}
