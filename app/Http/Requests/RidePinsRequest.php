<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-type Pin array{lat: float, lng: float}
 * @phpstan-type RidePins array{pickup: Pin, destination: Pin}
 */
class RidePinsRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return self::pinRules(required: true);
    }

    /** @return array<string, list<string>> */
    protected static function pinRules(bool $required): array
    {
        return [
            'pins' => [$required ? 'required' : 'nullable', 'array:pickup,destination'],
            'pins.pickup' => ['required_with:pins', 'array:lat,lng'],
            'pins.destination' => ['required_with:pins', 'array:lat,lng'],
            'pins.pickup.lat' => ['required_with:pins.pickup', 'numeric', 'between:-85.051128,85.051128'],
            'pins.pickup.lng' => ['required_with:pins.pickup', 'numeric', 'between:-180,180'],
            'pins.destination.lat' => ['required_with:pins.destination', 'numeric', 'between:-85.051128,85.051128'],
            'pins.destination.lng' => ['required_with:pins.destination', 'numeric', 'between:-180,180'],
        ];
    }

    /** @return RidePins|null */
    public function pins(): ?array
    {
        if (! $this->filled('pins')) {
            return null;
        }

        return [
            'pickup' => [
                'lat' => round($this->float('pins.pickup.lat'), 6),
                'lng' => round($this->float('pins.pickup.lng'), 6),
            ],
            'destination' => [
                'lat' => round($this->float('pins.destination.lat'), 6),
                'lng' => round($this->float('pins.destination.lng'), 6),
            ],
        ];
    }
}
