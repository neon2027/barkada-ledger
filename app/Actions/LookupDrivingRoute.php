<?php

namespace App\Actions;

use App\Http\Requests\RidePinsRequest;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * @phpstan-import-type Pin from RidePinsRequest
 * @phpstan-import-type RidePins from RidePinsRequest
 *
 * @phpstan-type DrivingRoute array{distance_m: int, duration_s: int, path: list<array{float, float}>}
 * @phpstan-type RouteMap array{pickup: Pin, destination: Pin, route: DrivingRoute|null}
 */
class LookupDrivingRoute
{
    /**
     * @param  RidePins  $pins
     * @return DrivingRoute|null
     */
    public function handle(array $pins): ?array
    {
        $baseUrl = rtrim(config()->string('services.barkada.routing_url'), '/');
        $coordinates = sprintf(
            '%.6F,%.6F;%.6F,%.6F',
            $pins['pickup']['lng'],
            $pins['pickup']['lat'],
            $pins['destination']['lng'],
            $pins['destination']['lat'],
        );

        if ($baseUrl === '') {
            return null;
        }

        return Cache::remember('barkada:route:'.hash('sha256', $baseUrl.$coordinates), now()->addHours(6), function () use ($baseUrl, $coordinates): ?array {
            if (parse_url($baseUrl, PHP_URL_HOST) === 'routing.openstreetmap.de' &&
                ! Cache::add('barkada:public-routing-cooldown', true, 2)) {
                return null;
            }

            try {
                $response = Http::acceptJson()
                    ->withUserAgent('Barkada/1.0 (+'.config()->string('app.url').')')
                    ->withoutRedirecting()
                    ->connectTimeout(2)
                    ->timeout(5)
                    ->get($baseUrl.'/route/v1/driving/'.$coordinates, [
                        'overview' => 'simplified',
                        'geometries' => 'geojson',
                        'generate_hints' => 'false',
                    ]);
            } catch (ConnectionException) {
                return null;
            }

            if (! $response->successful() || $response->json('code') !== 'Ok') {
                return null;
            }

            $distance = $response->json('routes.0.distance');
            $duration = $response->json('routes.0.duration');
            $coordinates = $response->json('routes.0.geometry.coordinates');

            if (! is_numeric($distance) || ! is_numeric($duration) ||
                ! is_finite((float) $distance) || $distance < 0 ||
                ! is_finite((float) $duration) || $duration < 0 ||
                ! is_array($coordinates) || count($coordinates) < 2 || count($coordinates) > 10_000) {
                return null;
            }

            $path = [];
            foreach ($coordinates as $point) {
                if (! is_array($point) || ! is_numeric($point[0] ?? null) || ! is_numeric($point[1] ?? null) ||
                    abs((float) $point[0]) > 180 || abs((float) $point[1]) > 90) {
                    return null;
                }

                $path[] = [(float) $point[0], (float) $point[1]];
            }

            return [
                'distance_m' => (int) round((float) $distance),
                'duration_s' => (int) round((float) $duration),
                'path' => $path,
            ];
        });
    }
}
