import { useHttp } from '@inertiajs/react';
import { MapPin, Route } from 'lucide-react';
import { useState } from 'react';
import { RideMap, RouteSummary } from '@/components/barkada/ride-map';
import type { DraftPins } from '@/components/barkada/ride-map';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { routePreview } from '@/routes/barkadas';
import type {
    DrivingRoute,
    MapPoint,
    RideMapData,
    RidePins,
} from '@/types/barkada';

type Props = {
    barkadaId: number;
    tileUrl: string;
    pins: DraftPins;
    savedMap: RideMapData | null;
    onPinsChange: (pins: DraftPins) => void;
    onPreviewStart: () => void;
    onPreviewEnd: () => void;
};

export function RoutePicker({
    barkadaId,
    tileUrl,
    pins,
    savedMap,
    onPinsChange,
    onPreviewStart,
    onPreviewEnd,
}: Props) {
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState<keyof DraftPins>('pickup');
    const [route, setRoute] = useState<DrivingRoute | null>(
        savedMap?.route ?? null,
    );
    const [attempted, setAttempted] = useState(false);
    const request = useHttp<
        { pins: RidePins | null },
        { route: DrivingRoute | null }
    >({ pins: null });

    function place(point: MapPoint) {
        onPinsChange({ ...pins, [active]: point });
        setRoute(null);
        setAttempted(false);
        if (active === 'pickup' && !pins.destination) {
            setActive('destination');
        }
    }

    function clear() {
        onPinsChange({ pickup: null, destination: null });
        setRoute(null);
        setAttempted(false);
        setActive('pickup');
    }

    async function preview() {
        if (!pins.pickup || !pins.destination) {
            return;
        }
        const currentPins = {
            pickup: pins.pickup,
            destination: pins.destination,
        };
        request.transform(() => ({ pins: currentPins }));
        onPreviewStart();
        try {
            const result = await request.submit(routePreview(barkadaId), {
                onHttpException: () => false,
                onNetworkError: () => false,
            });
            setRoute(result.route);
            if (result.route) {
                onPinsChange(currentPins);
            }
        } catch {
            setRoute(null);
        } finally {
            setAttempted(true);
            onPreviewEnd();
        }
    }

    return (
        <div className="grid gap-3">
            <Button
                type="button"
                variant="outline"
                size="sm"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="w-fit"
            >
                <MapPin />{' '}
                {open
                    ? 'Hide map'
                    : pins.pickup || pins.destination
                      ? 'Edit map pins'
                      : 'Pin on map'}
            </Button>
            {open && (
                <div className="grid gap-3 rounded-xl border border-border bg-barkada-warm p-3">
                    <div
                        className="flex flex-wrap gap-2"
                        aria-label="Choose which location to pin"
                        role="group"
                    >
                        {(['pickup', 'destination'] as const).map((pin) => (
                            <Button
                                key={pin}
                                type="button"
                                size="sm"
                                variant={active === pin ? 'default' : 'outline'}
                                aria-pressed={active === pin}
                                disabled={request.processing}
                                onClick={() => setActive(pin)}
                            >
                                {pin === 'pickup'
                                    ? 'A · Pickup'
                                    : 'B · Destination'}
                                {pins[pin] && (
                                    <span className="sr-only"> pinned</span>
                                )}
                            </Button>
                        ))}
                        {(pins.pickup || pins.destination) && (
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={request.processing}
                                onClick={clear}
                            >
                                Clear pins
                            </Button>
                        )}
                    </div>
                    <p
                        className="text-sm text-muted-foreground"
                        aria-live="polite"
                    >
                        {pins.pickup && pins.destination
                            ? 'Both pins placed. Select a location to move its pin.'
                            : `Tap the map to pin the ${active}. Drag to move around.`}
                    </p>
                    <RideMap
                        pins={pins}
                        tileUrl={tileUrl}
                        route={route}
                        activePin={active}
                        onPlace={request.processing ? undefined : place}
                    />
                    <div className="grid gap-2" aria-live="polite">
                        {route ? (
                            <RouteSummary route={route} />
                        ) : (
                            <>
                                {attempted && (
                                    <p className="text-sm text-muted-foreground">
                                        The driving route is unavailable for
                                        these pins. You can retry or save the
                                        pins.
                                    </p>
                                )}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="w-fit"
                                    disabled={
                                        !pins.pickup ||
                                        !pins.destination ||
                                        request.processing
                                    }
                                    onClick={() => void preview()}
                                >
                                    {request.processing ? (
                                        <Spinner />
                                    ) : (
                                        <Route />
                                    )}
                                    {request.processing
                                        ? 'Calculating route…'
                                        : 'Preview driving route'}
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
