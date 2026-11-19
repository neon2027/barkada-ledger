import { Form, Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, CalendarDays, CarFront, Check, MapPin } from 'lucide-react';
import { RideFormDialog } from '@/components/barkada/ride-form';
import { RideOffsetDialog } from '@/components/barkada/ride-offset-dialog';
import { RideProviderIcon } from '@/components/barkada/ride-provider-icon';
import { SavedRideMap } from '@/components/barkada/saved-ride-map';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
    formatOutingDate,
    formatPaymentDate,
    formatPeso,
    formatRideTime,
} from '@/lib/barkada';
import { rideProviderName } from '@/lib/ride-providers';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { show as showBarkada } from '@/routes/barkadas';
import { update } from '@/routes/barkadas/outings/rides/shares';
import type {
    Member,
    OffsetCandidate,
    Outing,
    Ride,
    RideShare,
} from '@/types/barkada';

type Props = {
    map_tile_url: string;
    offset_candidates: OffsetCandidate[];
    barkada: { id: number; name: string };
    outing: Outing;
    members: Member[];
    rides: Ride[];
};

export default function ShowOuting({
    barkada,
    outing,
    members,
    rides,
    map_tile_url,
    offset_candidates,
}: Props) {
    const viewerId = usePage().props.auth.user.id;
    const rideFormProps = {
        barkadaId: barkada.id,
        outingId: outing.id,
        members,
        viewerId,
        tileUrl: map_tile_url,
    };

    return (
        <div className="mx-auto grid w-full max-w-6xl gap-7 p-4 sm:p-8 lg:p-10">
            <Head title={outing.name} />
            <Link
                href={showBarkada(barkada.id)}
                className="inline-flex w-fit max-w-full items-center gap-2 text-sm font-medium text-barkada-income hover:underline"
            >
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 wrap-break-word">{barkada.name}</span>
            </Link>
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                    <p className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                        <CalendarDays className="size-4" aria-hidden="true" />{' '}
                        {formatOutingDate(outing.date)}
                    </p>
                    <h1 className="text-4xl font-semibold tracking-tight wrap-break-word">
                        {outing.name}
                    </h1>
                </div>
                <RideFormDialog {...rideFormProps} />
            </div>

            {rides.length === 0 ? (
                <div className="grid gap-2 rounded-xl border border-dashed border-border p-6">
                    <CarFront
                        className="size-5 text-barkada-income"
                        aria-hidden="true"
                    />
                    <p className="font-medium">No rides yet</p>
                    <p className="text-sm text-muted-foreground">
                        Add a ride you booked to see the fare split.
                    </p>
                </div>
            ) : (
                <div className="grid items-start gap-4 xl:grid-cols-2">
                    {rides.map((ride) => (
                        <RideCard
                            key={ride.id}
                            ride={ride}
                            offsetCandidates={offset_candidates}
                            {...rideFormProps}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

function RideCard({
    ride,
    barkadaId,
    outingId,
    members,
    viewerId,
    tileUrl,
    offsetCandidates,
}: {
    ride: Ride;
    barkadaId: number;
    outingId: number;
    members: Member[];
    viewerId: number;
    tileUrl: string;
    offsetCandidates: OffsetCandidate[];
}) {
    const collected = ride.shares.reduce(
        (total, share) =>
            total +
            (share.paid_at ? share.amount_centavos - share.offset_centavos : 0),
        0,
    );
    const offsetTotal = ride.shares.reduce(
        (total, share) => total + share.offset_centavos,
        0,
    );
    const outstanding =
        ride.booker === null
            ? 0
            : ride.shares.reduce(
                  (total, share) =>
                      total +
                      (share.can_record_payment
                          ? share.outstanding_centavos
                          : 0),
                  0,
              );
    const inactive = ride.shares.reduce(
        (total, share) =>
            total +
            (!share.is_booker_share &&
            (ride.booker === null || share.rider === null)
                ? share.outstanding_centavos
                : 0),
        0,
    );

    return (
        <article
            id={'ride-' + ride.id}
            className="min-w-0 scroll-mt-6 overflow-hidden rounded-2xl border border-border bg-card target:ring-2 target:ring-ring focus-within:border-primary/50"
            aria-labelledby={'ride-title-' + ride.id}
        >
            <div className="grid gap-4 bg-barkada-warm p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                        <RideProviderIcon
                            provider={ride.provider}
                            className="size-9 rounded-lg"
                        />
                        <div className="min-w-0">
                            <h2
                                id={'ride-title-' + ride.id}
                                className="font-semibold wrap-break-word"
                            >
                                {rideProviderName(
                                    ride.provider,
                                    ride.provider_name,
                                )}
                            </h2>
                            <p className="text-sm wrap-break-word text-muted-foreground">
                                Booked by{' '}
                                {ride.booker?.id === viewerId
                                    ? 'you'
                                    : (ride.booker?.name ?? 'a former member')}
                                {ride.ride_at && (
                                    <>
                                        {' '}
                                        ·{' '}
                                        <time dateTime={ride.ride_at}>
                                            {formatRideTime(ride.ride_at)}
                                        </time>
                                    </>
                                )}
                            </p>
                        </div>
                    </div>
                    {ride.can_manage && (
                        <RideFormDialog
                            barkadaId={barkadaId}
                            outingId={outingId}
                            members={members}
                            viewerId={viewerId}
                            tileUrl={tileUrl}
                            ride={ride}
                        />
                    )}
                </div>
                <dl className="grid gap-2 sm:grid-cols-2">
                    <div className="grid grid-cols-[1rem_1fr] items-start gap-x-2">
                        <span
                            className="mt-1 grid size-4 place-items-center"
                            aria-hidden="true"
                        >
                            <span className="size-2 rounded-full border-2 border-barkada-income" />
                        </span>
                        <div className="min-w-0">
                            <dt className="text-xs text-muted-foreground">
                                Pickup
                            </dt>
                            <dd className="font-medium wrap-break-word">
                                {ride.pickup}
                            </dd>
                        </div>
                    </div>
                    <div className="grid grid-cols-[1rem_1fr] items-start gap-x-2">
                        <MapPin
                            className="mt-1 size-4 text-barkada-income"
                            aria-hidden="true"
                        />
                        <div className="min-w-0">
                            <dt className="text-xs text-muted-foreground">
                                Destination
                            </dt>
                            <dd className="font-medium wrap-break-word">
                                {ride.destination}
                            </dd>
                        </div>
                    </div>
                </dl>
                {ride.route_map && (
                    <SavedRideMap savedMap={ride.route_map} tileUrl={tileUrl} />
                )}
            </div>

            <div className="grid gap-4 border-t border-dashed border-border p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold">Fare breakdown</h3>
                    <p className="text-xl font-semibold tracking-tight tabular-nums">
                        {formatPeso(ride.fare_centavos)}{' '}
                        <span className="text-sm font-normal text-muted-foreground">
                            total
                        </span>
                    </p>
                </div>
                <ul className="divide-y divide-border">
                    {ride.shares.map((share) => (
                        <li
                            key={share.id}
                            className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-2.5 first:pt-0 last:pb-0"
                        >
                            <div className="min-w-0 grow basis-28">
                                <p className="text-sm font-medium wrap-break-word">
                                    {share.rider?.name ?? 'Former member'}
                                    {share.rider?.id === viewerId && ' (you)'}
                                </p>
                                <ShareStatus
                                    share={share}
                                    bookerActive={ride.booker !== null}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                <span
                                    className={cn(
                                        'text-sm font-semibold tabular-nums',
                                        (share.paid_at ||
                                            (share.offset_centavos > 0 &&
                                                share.outstanding_centavos ===
                                                    0)) &&
                                            'text-barkada-income',
                                    )}
                                >
                                    {formatPeso(share.amount_centavos)}
                                </span>
                                <RideOffsetDialog
                                    barkadaId={barkadaId}
                                    outingId={outingId}
                                    rideId={ride.id}
                                    viewerId={viewerId}
                                    booker={ride.booker}
                                    share={share}
                                    candidates={offsetCandidates}
                                />
                                {ride.can_manage &&
                                    share.can_record_payment && (
                                        <PaymentButton
                                            barkadaId={barkadaId}
                                            outingId={outingId}
                                            rideId={ride.id}
                                            share={share}
                                        />
                                    )}
                            </div>
                        </li>
                    ))}
                </ul>
                <dl className="grid grid-cols-2 gap-3 rounded-lg bg-barkada-warm p-3 text-sm">
                    <div>
                        <dt className="text-muted-foreground">Collected</dt>
                        <dd className="font-semibold text-barkada-income tabular-nums">
                            {formatPeso(collected)}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">
                            Still to collect
                        </dt>
                        <dd className="font-semibold tabular-nums">
                            {formatPeso(outstanding)}
                        </dd>
                    </div>
                    {offsetTotal > 0 && (
                        <div className="col-span-2">
                            <dt className="text-muted-foreground">
                                Offset against other rides
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {formatPeso(offsetTotal)}
                            </dd>
                        </div>
                    )}
                    {inactive > 0 && (
                        <div className="col-span-2">
                            <dt className="text-muted-foreground">
                                Inactive shares
                            </dt>
                            <dd className="font-semibold tabular-nums">
                                {formatPeso(inactive)}
                            </dd>
                        </div>
                    )}
                </dl>
            </div>
        </article>
    );
}

function ShareStatus({
    share,
    bookerActive,
}: {
    share: RideShare;
    bookerActive: boolean;
}) {
    if (share.is_booker_share) {
        return (
            <span className="text-xs text-muted-foreground">
                Booker’s share
            </span>
        );
    }

    if (share.paid_at) {
        return (
            <span className="flex flex-wrap items-center gap-x-1 text-xs text-barkada-income">
                <Check className="size-3" aria-hidden="true" /> Paid ·{' '}
                {formatPaymentDate(share.paid_at)}
                {share.offset_centavos > 0 &&
                    ` · ${formatPeso(share.offset_centavos)} offset`}
            </span>
        );
    }

    if (share.amount_centavos === 0) {
        return (
            <span className="text-xs text-muted-foreground">
                No payment due
            </span>
        );
    }

    if (share.outstanding_centavos === 0) {
        return (
            <span className="flex items-center gap-1 text-xs text-barkada-income">
                <Check className="size-3" aria-hidden="true" /> Paid by offset
            </span>
        );
    }

    if (!bookerActive || !share.rider) {
        return (
            <span className="text-xs text-muted-foreground">
                Inactive share
            </span>
        );
    }

    if (share.offset_centavos > 0) {
        return (
            <span className="text-xs text-barkada-pending">
                {formatPeso(share.offset_centavos)} offset ·{' '}
                {formatPeso(share.outstanding_centavos)} left
            </span>
        );
    }

    return (
        <Badge
            variant="outline"
            className="mt-0.5 border-barkada-pending/45 text-barkada-pending"
        >
            Unpaid
        </Badge>
    );
}

function PaymentButton({
    barkadaId,
    outingId,
    rideId,
    share,
}: {
    barkadaId: number;
    outingId: number;
    rideId: number;
    share: RideShare;
}) {
    const paid = share.paid_at !== null;
    return (
        <Form
            {...update.form({
                barkada: barkadaId,
                outing: outingId,
                ride: rideId,
                share: share.id,
            })}
            options={{ preserveScroll: true }}
            className="grid justify-items-end gap-1"
        >
            {({ processing, errors }) => (
                <>
                    <input type="hidden" name="paid" value={paid ? '0' : '1'} />
                    {!paid && (
                        <input
                            type="hidden"
                            name="expected_centavos"
                            value={share.outstanding_centavos}
                        />
                    )}
                    <Button
                        type="submit"
                        size="sm"
                        variant={paid ? 'ghost' : 'outline'}
                        disabled={processing}
                    >
                        {processing && <Spinner />}
                        {paid ? 'Undo paid' : 'Mark paid'}
                        <span className="sr-only">
                            {' '}
                            for {share.rider?.name}
                        </span>
                    </Button>
                    <InputError message={errors.paid} />
                </>
            )}
        </Form>
    );
}

ShowOuting.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};
