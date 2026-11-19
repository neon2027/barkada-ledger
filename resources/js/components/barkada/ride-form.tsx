import { useForm } from '@inertiajs/react';
import { Pencil, Plus } from 'lucide-react';
import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import type { DraftPins } from '@/components/barkada/ride-map';
import { RideProviderIcon } from '@/components/barkada/ride-provider-icon';
import { RoutePicker } from '@/components/barkada/route-picker';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { formatPeso } from '@/lib/barkada';
import { rideProviderGroups } from '@/lib/ride-providers';
import { cn } from '@/lib/utils';
import { store, update } from '@/routes/barkadas/outings/rides';
import type { MapPoint, Member, Ride, RideProvider } from '@/types/barkada';

type RideFormValues = {
    provider: RideProvider;
    provider_name: string;
    pickup: string;
    destination: string;
    fare: string;
    booker_rode: boolean;
    rider_ids: number[];
};

type Props = {
    barkadaId: number;
    outingId: number;
    viewerId: number;
    tileUrl: string;
    members: Member[];
    ride?: Ride;
};

export function RideFormDialog(props: Props) {
    const [open, setOpen] = useState(false);
    const splitIsLocked = props.ride && !props.ride.can_change_split;
    const hasFormerRider = props.ride?.shares.some(
        (share) => share.rider === null,
    );
    const hasOffset = props.ride?.shares.some(
        (share) => share.offset_centavos > 0,
    );

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {props.ride ? (
                    <Button variant="outline" size="sm">
                        <Pencil /> Edit ride
                    </Button>
                ) : (
                    <Button size="lg">
                        <Plus /> Add ride
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>
                        {props.ride ? 'Edit ride' : 'Add a ride you booked'}
                    </DialogTitle>
                    <DialogDescription>
                        {splitIsLocked &&
                            hasFormerRider &&
                            'This split includes a former member. You can still correct the provider and route.'}
                        {splitIsLocked &&
                            !hasFormerRider &&
                            hasOffset &&
                            'This split has an offset. You can still correct the provider and route.'}
                        {splitIsLocked &&
                            !hasFormerRider &&
                            !hasOffset &&
                            'Undo recorded payments before changing the fare or riders.'}
                        {!splitIsLocked &&
                            'Enter the final fare and select who was on the ride.'}
                    </DialogDescription>
                </DialogHeader>
                <RideForm {...props} onSaved={() => setOpen(false)} />
            </DialogContent>
        </Dialog>
    );
}

function RideForm({
    barkadaId,
    outingId,
    viewerId,
    tileUrl,
    members,
    ride,
    onSaved,
}: Props & { onSaved: () => void }) {
    const fieldId = useId();
    const canChangeSplit = ride?.can_change_split ?? true;
    const [pins, setPins] = useState<DraftPins>(() => ({
        pickup: ride?.route_map?.pickup ?? null,
        destination: ride?.route_map?.destination ?? null,
    }));
    const [pinsEdited, setPinsEdited] = useState(false);
    const [routing, setRouting] = useState(false);
    const form = useForm<RideFormValues>({
        provider: ride?.provider ?? 'Grab',
        provider_name: ride?.provider_name ?? '',
        pickup: ride?.pickup ?? '',
        destination: ride?.destination ?? '',
        fare: ride ? (ride.fare_centavos / 100).toFixed(2) : '',
        booker_rode: ride
            ? ride.shares.some((share) => share.is_booker_share)
            : true,
        rider_ids:
            ride?.shares.flatMap((share) =>
                share.rider && !share.is_booker_share ? [share.rider.id] : [],
            ) ?? [],
    });
    const selectedRiders = members.filter((member) =>
        member.id === viewerId
            ? form.data.booker_rode
            : form.data.rider_ids.includes(member.id),
    );
    const preview = calculatePreview(form.data.fare, selectedRiders);
    const riderError =
        form.errors.booker_rode ||
        form.errors.rider_ids ||
        Object.entries(form.errors).find(([key]) =>
            key.startsWith('rider_ids.'),
        )?.[1];
    const pinError = Object.entries(form.errors).find(
        ([field]) => field === 'pins' || field.startsWith('pins.'),
    )?.[1];

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const context = { barkada: barkadaId, outing: outingId };
        form.transform((data) => ({
            ...(canChangeSplit
                ? data
                : {
                      provider: data.provider,
                      provider_name: data.provider_name,
                      pickup: data.pickup,
                      destination: data.destination,
                  }),
            ...(pinsEdited
                ? { pins: pins.pickup || pins.destination ? pins : null }
                : {}),
        }));
        form.submit(
            ride ? update({ ...context, ride: ride.id }) : store(context),
            {
                preserveScroll: true,
                onSuccess: onSaved,
            },
        );
    }

    function updatePins(nextPins: DraftPins) {
        setPins(nextPins);
        setPinsEdited(true);
        form.setData((data) => ({
            ...data,
            pickup: pinLabel(data.pickup, pins.pickup, nextPins.pickup),
            destination: pinLabel(
                data.destination,
                pins.destination,
                nextPins.destination,
            ),
        }));
    }

    return (
        <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-2">
                <Label htmlFor={fieldId + 'provider'}>Ride provider</Label>
                <Select
                    value={form.data.provider}
                    onValueChange={(provider) =>
                        form.setData('provider', provider as RideProvider)
                    }
                >
                    <SelectTrigger
                        id={fieldId + 'provider'}
                        className="w-full data-[size=default]:h-11"
                        aria-invalid={Boolean(form.errors.provider)}
                        aria-describedby={
                            form.errors.provider
                                ? fieldId + 'provider-error'
                                : undefined
                        }
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                        className="z-60 max-h-[min(19rem,var(--radix-select-content-available-height))] w-(--radix-select-trigger-width) border-input"
                        avoidCollisions
                        collisionPadding={12}
                    >
                        {rideProviderGroups.map(({ label, options }) => (
                            <SelectGroup key={label}>
                                <SelectLabel>{label}</SelectLabel>
                                {Object.entries(options).map(
                                    ([provider, { name }]) => (
                                        <SelectItem
                                            key={provider}
                                            value={provider}
                                            textValue={name}
                                        >
                                            <RideProviderIcon
                                                provider={
                                                    provider as RideProvider
                                                }
                                                className="size-6"
                                            />
                                            {name}
                                        </SelectItem>
                                    ),
                                )}
                            </SelectGroup>
                        ))}
                    </SelectContent>
                </Select>
                <InputError
                    id={fieldId + 'provider-error'}
                    message={form.errors.provider}
                />
            </div>
            {form.data.provider === 'Other' && (
                <div className="grid gap-2">
                    <Label htmlFor={fieldId + 'provider-name'}>
                        Provider name
                    </Label>
                    <Input
                        id={fieldId + 'provider-name'}
                        required
                        maxLength={80}
                        value={form.data.provider_name}
                        onChange={(event) =>
                            form.setData('provider_name', event.target.value)
                        }
                        aria-invalid={Boolean(form.errors.provider_name)}
                        aria-describedby={
                            form.errors.provider_name
                                ? fieldId + 'provider-name-error'
                                : undefined
                        }
                    />
                    <InputError
                        id={fieldId + 'provider-name-error'}
                        message={form.errors.provider_name}
                    />
                </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
                {(['pickup', 'destination'] as const).map((field) => (
                    <div key={field} className="grid gap-2">
                        <Label htmlFor={fieldId + field}>
                            {field === 'pickup' ? 'Pickup' : 'Destination'}
                        </Label>
                        <Input
                            id={fieldId + field}
                            value={form.data[field]}
                            onChange={(event) =>
                                form.setData(field, event.target.value)
                            }
                            required
                            maxLength={255}
                            aria-invalid={Boolean(form.errors[field])}
                            aria-describedby={
                                form.errors[field]
                                    ? fieldId + field + '-error'
                                    : undefined
                            }
                        />
                        <InputError
                            id={fieldId + field + '-error'}
                            message={form.errors[field]}
                        />
                    </div>
                ))}
            </div>
            <RoutePicker
                barkadaId={barkadaId}
                tileUrl={tileUrl}
                pins={pins}
                savedMap={ride?.route_map ?? null}
                onPinsChange={updatePins}
                onPreviewStart={() => setRouting(true)}
                onPreviewEnd={() => setRouting(false)}
            />
            <InputError
                message={
                    pinError
                        ? 'Place both map pins, or clear them to save using place names.'
                        : undefined
                }
            />
            {canChangeSplit && (
                <>
                    <div className="grid gap-2">
                        <Label htmlFor={fieldId + 'fare'}>Final fare (₱)</Label>
                        <Input
                            id={fieldId + 'fare'}
                            inputMode="decimal"
                            value={form.data.fare}
                            onChange={(event) =>
                                form.setData('fare', event.target.value)
                            }
                            placeholder="500.00"
                            required
                            maxLength={10}
                            aria-invalid={Boolean(form.errors.fare)}
                            aria-describedby={
                                form.errors.fare
                                    ? fieldId + 'fare-error'
                                    : undefined
                            }
                        />
                        <InputError
                            id={fieldId + 'fare-error'}
                            message={form.errors.fare}
                        />
                    </div>
                    <fieldset
                        className="min-w-0"
                        aria-describedby={
                            riderError ? fieldId + 'riders-error' : undefined
                        }
                    >
                        <legend className="mb-2 text-sm font-medium">
                            Riders
                        </legend>
                        <div className="grid gap-2 sm:grid-cols-2">
                            <RiderCheckbox
                                id={fieldId + 'booker-rode'}
                                label="I was on this ride"
                                checked={form.data.booker_rode}
                                onCheckedChange={(checked) =>
                                    form.setData('booker_rode', checked)
                                }
                            />
                            {members
                                .filter((member) => member.id !== viewerId)
                                .map((member) => (
                                    <RiderCheckbox
                                        key={member.id}
                                        id={fieldId + 'rider-' + member.id}
                                        label={member.name}
                                        checked={form.data.rider_ids.includes(
                                            member.id,
                                        )}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'rider_ids',
                                                checked
                                                    ? [
                                                          ...form.data
                                                              .rider_ids,
                                                          member.id,
                                                      ]
                                                    : form.data.rider_ids.filter(
                                                          (id) =>
                                                              id !== member.id,
                                                      ),
                                            )
                                        }
                                    />
                                ))}
                        </div>
                        <InputError
                            id={fieldId + 'riders-error'}
                            className="mt-2"
                            message={riderError}
                        />
                    </fieldset>
                    {preview.length > 0 && (
                        <div
                            className="grid gap-2 rounded-lg bg-barkada-warm p-3"
                            aria-live="polite"
                        >
                            <p className="text-sm font-semibold">
                                Equal split preview
                            </p>
                            <dl className="grid gap-1">
                                {preview.map(({ member, share }) => (
                                    <div
                                        className="flex justify-between gap-3 text-sm"
                                        key={member.id}
                                    >
                                        <dt className="min-w-0 wrap-break-word">
                                            {member.id === viewerId
                                                ? 'Your share'
                                                : member.name}
                                        </dt>
                                        <dd className="shrink-0 font-medium tabular-nums">
                                            {formatPeso(share)}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    )}
                </>
            )}
            <Button type="submit" disabled={form.processing || routing}>
                {form.processing && <Spinner />}
                {ride ? 'Save changes' : 'Save ride'}
            </Button>
        </form>
    );
}

function RiderCheckbox({
    id,
    label,
    checked,
    onCheckedChange,
}: {
    id: string;
    label: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}) {
    return (
        <Label
            htmlFor={id}
            className={cn(
                'flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 leading-snug hover:bg-accent/45',
                checked && 'border-primary/40 bg-accent/55',
            )}
        >
            <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={(value) => onCheckedChange(value === true)}
                className="size-5 cursor-pointer border-muted-foreground/65"
            />
            <span className="min-w-0 wrap-break-word">{label}</span>
        </Label>
    );
}

function formatPin(point: MapPoint) {
    return `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
}

function pinLabel(
    label: string,
    previous: MapPoint | null,
    next: MapPoint | null,
) {
    if (label.trim() && (!previous || label !== formatPin(previous))) {
        return label;
    }

    return next ? formatPin(next) : '';
}

function calculatePreview(fare: string, members: Member[]) {
    if (
        !/^[0-9]{1,7}(\.[0-9]{1,2})?$/.test(fare.trim()) ||
        members.length === 0
    ) {
        return [];
    }

    const [pesos, centavos = ''] = fare.trim().split('.');
    const amount = Number(pesos) * 100 + Number(centavos.padEnd(2, '0'));

    if (amount === 0) {
        return [];
    }

    const base = Math.floor(amount / members.length);
    const remainder = amount % members.length;

    return [...members]
        .sort((a, b) => a.id - b.id)
        .map((member, position) => ({
            member,
            share: base + Number(position < remainder),
        }));
}
