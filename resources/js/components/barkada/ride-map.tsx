import { Crosshair, Maximize2, Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
    fitMap,
    maxZoom,
    minZoom,
    project,
    tileSize,
    unproject,
    visibleTiles,
} from '@/lib/ride-map';
import type { Pixel, Size, View } from '@/lib/ride-map';
import { cn } from '@/lib/utils';
import type { DrivingRoute, MapPoint } from '@/types/barkada';

export type DraftPins = {
    pickup: MapPoint | null;
    destination: MapPoint | null;
};

type Props = {
    pins: DraftPins;
    route: DrivingRoute | null;
    tileUrl: string;
    activePin?: keyof DraftPins;
    onPlace?: (point: MapPoint) => void;
};

type Drag = {
    pointerId: number;
    start: Pixel;
    center: Pixel;
    zoom: number;
    moved: boolean;
};

export function RideMap({ pins, route, tileUrl, activePin, onPlace }: Props) {
    const map = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const drag = useRef<Drag | null>(null);
    const [size, setSize] = useState<Size>({ width: 0, height: 0 });
    const [view, setView] = useState<View | null>(null);
    const [failedTiles, setFailedTiles] = useState<string[]>([]);
    const path = route?.path;
    const points = [pins.pickup, pins.destination].filter(
        (point) => point !== null,
    );
    const fit = fitMap(
        [...points, ...(path ?? []).map(([lng, lat]) => ({ lng, lat }))],
        size,
    );
    const current = view ?? fit;
    const { zoom } = current;
    const center = project(current.center, zoom);
    const left = center.x - size.width / 2;
    const top = center.y - size.height / 2;
    const tiles =
        size.width > 0 && size.height > 0
            ? visibleTiles({ x: left, y: top }, size, zoom, tileUrl)
            : [];

    useEffect(() => {
        const element = map.current;
        if (!element) {
            return;
        }
        const observer = new ResizeObserver(([entry]) => {
            setSize({
                width: entry.contentRect.width,
                height: entry.contentRect.height,
            });
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const element = canvas.current;
        const context = element?.getContext('2d');
        if (!element || !context) {
            return;
        }
        const ratio = window.devicePixelRatio || 1;
        element.width = Math.round(size.width * ratio);
        element.height = Math.round(size.height * ratio);
        context.scale(ratio, ratio);
        if (!path?.length) {
            return;
        }

        context.beginPath();
        path.forEach(([lng, lat], index) => {
            const { x, y } = project({ lng, lat }, zoom);
            if (index === 0) {
                context.moveTo(x - left, y - top);
            } else {
                context.lineTo(x - left, y - top);
            }
        });
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.lineWidth = 8;
        context.strokeStyle = '#fff';
        context.stroke();
        context.lineWidth = 5;
        context.strokeStyle = '#245cc5';
        context.stroke();
    }, [left, top, path, size, zoom]);

    function pick(point: MapPoint) {
        setView(current);
        onPlace?.({
            lat: Math.round(point.lat * 1e6) / 1e6,
            lng: Math.round(point.lng * 1e6) / 1e6,
        });
    }

    function changeZoom(delta: number) {
        setView({
            center: current.center,
            zoom: Math.min(maxZoom, Math.max(minZoom, zoom + delta)),
        });
    }

    function handleKey(event: KeyboardEvent<HTMLDivElement>) {
        const step = 64;
        const directions: Record<string, Pixel> = {
            ArrowLeft: { x: -step, y: 0 },
            ArrowRight: { x: step, y: 0 },
            ArrowUp: { x: 0, y: -step },
            ArrowDown: { x: 0, y: step },
        };
        const direction = directions[event.key];
        if (direction) {
            event.preventDefault();
            setView({
                center: unproject(
                    { x: center.x + direction.x, y: center.y + direction.y },
                    zoom,
                ),
                zoom,
            });
        } else if (
            event.key === '+' ||
            event.key === '=' ||
            event.key === '-'
        ) {
            event.preventDefault();
            changeZoom(event.key === '-' ? -1 : 1);
        } else if (event.key === 'Enter' && onPlace) {
            event.preventDefault();
            pick(current.center);
        }
    }

    function startDrag(event: PointerEvent<HTMLDivElement>) {
        if (!event.isPrimary || event.button !== 0) {
            return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
            pointerId: event.pointerId,
            start: { x: event.clientX, y: event.clientY },
            center,
            zoom,
            moved: false,
        };
    }

    function moveDrag(event: PointerEvent<HTMLDivElement>) {
        const start = drag.current;
        if (!start || start.pointerId !== event.pointerId) {
            return;
        }

        const x = event.clientX - start.start.x;
        const y = event.clientY - start.start.y;
        if (start.moved || Math.hypot(x, y) > 5) {
            start.moved = true;
            setView({
                center: unproject(
                    { x: start.center.x - x, y: start.center.y - y },
                    start.zoom,
                ),
                zoom: start.zoom,
            });
        }
    }

    function endDrag(event: PointerEvent<HTMLDivElement>) {
        const start = drag.current;
        if (!start || start.pointerId !== event.pointerId) {
            return;
        }
        drag.current = null;
        if (!start.moved && onPlace) {
            const rect = event.currentTarget.getBoundingClientRect();
            pick(
                unproject(
                    {
                        x: left + event.clientX - rect.left,
                        y: top + event.clientY - rect.top,
                    },
                    zoom,
                ),
            );
        }
    }

    return (
        <div className="relative isolate h-64 overflow-hidden rounded-xl border border-border bg-[#e4eadf] sm:h-72">
            <div
                ref={map}
                role="region"
                aria-label={
                    onPlace
                        ? `Map for ${activePin}. Use arrow keys to move, plus or minus to zoom, and Enter to pin the center.`
                        : 'Driving route map. Use arrow keys to move and plus or minus to zoom.'
                }
                tabIndex={0}
                onPointerDown={startDrag}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onLostPointerCapture={() => {
                    drag.current = null;
                }}
                onKeyDown={handleKey}
                className={cn(
                    'absolute inset-0 touch-none overflow-hidden select-none focus-visible:outline-2 focus-visible:-outline-offset-3',
                    onPlace
                        ? 'cursor-crosshair active:cursor-grabbing'
                        : 'cursor-grab active:cursor-grabbing',
                )}
            >
                {tiles.map((tile) => (
                    <img
                        key={tile.url}
                        src={tile.url}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="origin"
                        draggable={false}
                        width={tileSize}
                        height={tileSize}
                        style={{ left: tile.left, top: tile.top }}
                        onLoad={() =>
                            setFailedTiles((failed) =>
                                failed.includes(tile.url)
                                    ? failed.filter((url) => url !== tile.url)
                                    : failed,
                            )
                        }
                        onError={() =>
                            setFailedTiles((failed) =>
                                failed.includes(tile.url)
                                    ? failed
                                    : [...failed, tile.url].slice(-48),
                            )
                        }
                        className={cn(
                            'pointer-events-none absolute max-w-none',
                            failedTiles.includes(tile.url) && 'invisible',
                        )}
                    />
                ))}
                <canvas
                    ref={canvas}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 size-full"
                />
                {(['pickup', 'destination'] as const).map((key) => {
                    const point = pins[key];
                    if (!point) {
                        return null;
                    }
                    const { x, y } = project(point, zoom);
                    return (
                        <span
                            key={key}
                            aria-hidden="true"
                            style={{ left: x - left, top: y - top }}
                            className={cn(
                                'pointer-events-none absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white text-xs font-semibold text-white shadow-sm',
                                key === 'pickup'
                                    ? 'bg-[#17634d]'
                                    : 'bg-[#a03e24]',
                            )}
                        >
                            {key === 'pickup' ? 'A' : 'B'}
                        </span>
                    );
                })}
                {onPlace && (
                    <Crosshair
                        className="pointer-events-none absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-[#263631] drop-shadow-[0_0_2px_white]"
                        aria-hidden="true"
                    />
                )}
            </div>

            <div className="absolute top-2 right-2 flex flex-col gap-1">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Zoom in"
                    disabled={zoom >= maxZoom}
                    onClick={() => changeZoom(1)}
                >
                    <Plus />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Zoom out"
                    disabled={zoom <= minZoom}
                    onClick={() => changeZoom(-1)}
                >
                    <Minus />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Fit pins and route"
                    onClick={() => setView(null)}
                >
                    <Maximize2 />
                </Button>
            </div>
            {tiles.length > 0 &&
                tiles.every((tile) => failedTiles.includes(tile.url)) && (
                    <p
                        role="status"
                        className="pointer-events-none absolute top-2 left-2 rounded bg-background px-2 py-1 text-xs"
                    >
                        Map tiles unavailable
                    </p>
                )}
            <p className="absolute right-0 bottom-0 max-w-full rounded-tl bg-background/95 px-2 py-0.5 text-[0.65rem] text-foreground">
                <a
                    className="underline underline-offset-2"
                    href="https://www.openstreetmap.org/copyright"
                    target="_blank"
                    rel="noreferrer"
                >
                    © OpenStreetMap contributors
                </a>
                {' · '}
                <a
                    className="underline underline-offset-2"
                    href="https://www.openstreetmap.org/fixthemap"
                    target="_blank"
                    rel="noreferrer"
                >
                    Report a map issue
                </a>
            </p>
        </div>
    );
}

export function RouteSummary({ route }: { route: DrivingRoute }) {
    const distance =
        route.distance_m < 1000
            ? `${route.distance_m} m`
            : `${(route.distance_m / 1000).toFixed(1)} km`;
    const minutes = Math.max(1, Math.round(route.duration_s / 60));
    return (
        <p className="text-sm text-muted-foreground">
            Estimated driving route · {distance} · {minutes} min
            {' · '}
            <a
                className="underline underline-offset-2"
                href="https://project-osrm.org/"
                target="_blank"
                rel="noreferrer"
            >
                OSRM
            </a>
        </p>
    );
}
