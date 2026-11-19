import { Form } from '@inertiajs/react';
import { ArrowLeftRight } from 'lucide-react';
import { useId, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { formatOutingDate, formatPeso } from '@/lib/barkada';
import { offset } from '@/routes/barkadas/outings/rides/shares';
import type { Member, OffsetCandidate, RideShare } from '@/types/barkada';

type Props = {
    barkadaId: number;
    outingId: number;
    rideId: number;
    viewerId: number;
    booker: Member | null;
    share: RideShare;
    candidates: OffsetCandidate[];
};

export function RideOffsetDialog({
    barkadaId,
    outingId,
    rideId,
    viewerId,
    booker,
    share,
    candidates,
}: Props) {
    const [open, setOpen] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const field = useId();
    const iOwe = share.rider?.id === viewerId;
    const friend = iOwe ? booker : share.rider;

    if (
        !friend ||
        !share.rider ||
        !booker ||
        (booker.id !== viewerId && !iOwe) ||
        !share.can_record_payment ||
        share.outstanding_centavos <= 0
    ) {
        return null;
    }

    const options = candidates.filter(
        (candidate) =>
            candidate.rider_id === booker.id &&
            candidate.booker_id === share.rider?.id,
    );
    const target =
        options.find((candidate) => candidate.id === selectedId) ?? options[0];
    if (!target) {
        return null;
    }

    const adjustment = Math.min(
        share.outstanding_centavos,
        target.outstanding_centavos,
    );
    const youOwe = iOwe
        ? share.outstanding_centavos
        : target.outstanding_centavos;
    const theyOwe = iOwe
        ? target.outstanding_centavos
        : share.outstanding_centavos;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <ArrowLeftRight /> Offset balances
                    <span className="sr-only"> with {friend.name}</span>
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Offset balances</DialogTitle>
                    <DialogDescription>
                        Apply {formatPeso(adjustment)} to both unpaid shares
                        between you and {friend.name}. The offset is final.
                    </DialogDescription>
                </DialogHeader>
                <Form
                    {...offset.form({
                        barkada: barkadaId,
                        outing: outingId,
                        ride: rideId,
                        share: share.id,
                    })}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    className="grid gap-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <input
                                type="hidden"
                                name="other_share_id"
                                value={target.id}
                            />
                            <input
                                type="hidden"
                                name="expected_centavos"
                                value={adjustment}
                            />
                            <div className="grid gap-2">
                                {options.length > 1 ? (
                                    <>
                                        <Label htmlFor={field}>
                                            Opposite ride
                                        </Label>
                                        <select
                                            id={field}
                                            value={target.id}
                                            onChange={(event) =>
                                                setSelectedId(
                                                    Number(event.target.value),
                                                )
                                            }
                                            disabled={processing}
                                            className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base md:text-sm"
                                        >
                                            {options.map((candidate) => (
                                                <option
                                                    key={candidate.id}
                                                    value={candidate.id}
                                                >
                                                    {candidate.outing_name} ·{' '}
                                                    {candidate.pickup} →{' '}
                                                    {candidate.destination} ·{' '}
                                                    {formatPeso(
                                                        candidate.outstanding_centavos,
                                                    )}
                                                </option>
                                            ))}
                                        </select>
                                    </>
                                ) : (
                                    <p className="text-sm font-medium">
                                        Opposite ride
                                    </p>
                                )}
                                <p className="text-sm wrap-break-word text-muted-foreground">
                                    {target.outing_name} ·{' '}
                                    {formatOutingDate(target.outing_date)}
                                    <br />
                                    {target.pickup} → {target.destination}
                                </p>
                            </div>
                            <dl className="grid gap-3 rounded-xl bg-barkada-warm p-4 text-sm">
                                {[
                                    {
                                        label: `You owe ${friend.name}`,
                                        amount: youOwe,
                                    },
                                    {
                                        label: `${friend.name} owes you`,
                                        amount: theyOwe,
                                    },
                                ].map(({ label, amount }) => (
                                    <div key={label} className="grid gap-0.5">
                                        <dt className="font-medium wrap-break-word">
                                            {label}
                                        </dt>
                                        <dd className="tabular-nums">
                                            <span className="text-muted-foreground">
                                                {formatPeso(amount)}
                                            </span>
                                            <span aria-hidden="true"> → </span>
                                            <span className="sr-only">
                                                {' '}
                                                changes to{' '}
                                            </span>
                                            <span className="font-semibold">
                                                {formatPeso(
                                                    amount - adjustment,
                                                )}
                                            </span>
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            <InputError
                                message={
                                    errors.other_share_id ??
                                    errors.expected_centavos
                                }
                            />
                            <Button type="submit" disabled={processing}>
                                {processing && <Spinner />} Apply{' '}
                                {formatPeso(adjustment)} offset
                            </Button>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
