import type { MapPoint } from '@/types/barkada';

export const tileSize = 256;
export const minZoom = 2;
export const maxZoom = 19;
const maxLatitude = 85.051128;
const defaultCenter: MapPoint = { lat: 14.5995, lng: 120.9842 };

export type Pixel = { x: number; y: number };
export type Size = { width: number; height: number };
export type View = { center: MapPoint; zoom: number };

const clamp = (value: number, minimum: number, maximum: number) =>
    Math.min(maximum, Math.max(minimum, value));

export function project(point: MapPoint, zoom: number): Pixel {
    const worldSize = tileSize * 2 ** zoom;
    const latitude =
        (clamp(point.lat, -maxLatitude, maxLatitude) * Math.PI) / 180;
    return {
        x: ((point.lng + 180) / 360) * worldSize,
        y: (0.5 - Math.asinh(Math.tan(latitude)) / (2 * Math.PI)) * worldSize,
    };
}

export function unproject({ x, y }: Pixel, zoom: number): MapPoint {
    const worldSize = tileSize * 2 ** zoom;
    const lat =
        (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / worldSize))) * 180) /
        Math.PI;
    return {
        lng: clamp((x / worldSize) * 360 - 180, -180, 180),
        lat: clamp(lat, -maxLatitude, maxLatitude),
    };
}

export function fitMap(points: MapPoint[], size: Size): View {
    if (points.length === 0) {
        return { center: defaultCenter, zoom: 13 };
    }

    let west = Infinity;
    let east = -Infinity;
    let north = Infinity;
    let south = -Infinity;
    for (const point of points) {
        const { x, y } = project(point, 0);
        west = Math.min(west, x);
        east = Math.max(east, x);
        north = Math.min(north, y);
        south = Math.max(south, y);
    }

    const scale = Math.min(
        Math.max(1, size.width - 72) / (east - west),
        Math.max(1, size.height - 72) / (south - north),
    );

    return {
        center: unproject({ x: (west + east) / 2, y: (north + south) / 2 }, 0),
        zoom: clamp(Math.floor(Math.log2(scale)), minZoom, 16),
    };
}

export function visibleTiles(
    origin: Pixel,
    size: Size,
    zoom: number,
    template: string,
) {
    const tiles = [];
    const maxIndex = 2 ** zoom - 1;
    for (
        let x = Math.max(0, Math.floor(origin.x / tileSize));
        x <=
        Math.min(maxIndex, Math.floor((origin.x + size.width - 1) / tileSize));
        x++
    ) {
        for (
            let y = Math.max(0, Math.floor(origin.y / tileSize));
            y <=
            Math.min(
                maxIndex,
                Math.floor((origin.y + size.height - 1) / tileSize),
            );
            y++
        ) {
            tiles.push({
                url: template
                    .replace('{z}', String(zoom))
                    .replace('{x}', String(x))
                    .replace('{y}', String(y)),
                left: x * tileSize - origin.x,
                top: y * tileSize - origin.y,
            });
        }
    }
    return tiles;
}
