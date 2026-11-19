import { Map } from 'lucide-react';
import { useState } from 'react';
import { RideMap, RouteSummary } from '@/components/barkada/ride-map';
import type { RideMapData } from '@/types/barkada';

export function SavedRideMap({
    savedMap,
    tileUrl,
}: {
    savedMap: RideMapData;
    tileUrl: string;
}) {
    const [open, setOpen] = useState(false);

    return (
        <details onToggle={(event) => setOpen(event.currentTarget.open)}>
            <summary className="w-fit cursor-pointer list-none rounded-sm text-sm font-medium text-barkada-income hover:underline [&::-webkit-details-marker]:hidden">
                <span className="inline-flex items-center gap-2">
                    <Map className="size-4" aria-hidden="true" />{' '}
                    {open ? 'Hide map' : 'View map'}
                </span>
            </summary>
            {open && (
                <div className="mt-3 grid gap-2">
                    <RideMap
                        pins={savedMap}
                        route={savedMap.route}
                        tileUrl={tileUrl}
                    />
                    <p className="text-xs text-muted-foreground">
                        A · Pickup &nbsp; B · Destination
                    </p>
                    {savedMap.route ? (
                        <RouteSummary route={savedMap.route} />
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            Driving route unavailable.
                        </p>
                    )}
                </div>
            )}
        </details>
    );
}
