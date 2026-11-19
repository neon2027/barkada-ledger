<?php

namespace App\Http\Requests;

use App\RideProvider;
use Illuminate\Validation\Rule;

/** @phpstan-import-type RidePins from RidePinsRequest */
class SaveRideRequest extends RidePinsRequest
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return [
            'provider' => ['required', Rule::enum(RideProvider::class)],
            'provider_name' => ['exclude_unless:provider,'.RideProvider::Other->value, 'required', 'string', 'max:80'],
            'pickup' => ['required', 'string', 'max:255'],
            'destination' => ['required', 'string', 'max:255'],
            'fare' => [
                $this->isMethod('POST') ? 'required' : 'sometimes',
                'required',
                'string',
                'regex:/\A[0-9]{1,7}(?:\.[0-9]{1,2})?\z/',
            ],
            'booker_rode' => ['required_with:fare', 'boolean'],
            'rider_ids' => ['sometimes', 'array', 'list', 'max:100'],
            'rider_ids.*' => ['integer', 'min:1', 'distinct'],
            ...self::pinRules(required: false),
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'fare.regex' => 'Enter a peso amount with up to two decimal places.',
            'provider_name.required' => 'Enter the name of the transport provider.',
            'rider_ids.*.distinct' => 'Select each rider only once.',
        ];
    }

    /**
     * @return array{provider: string, provider_name: ?string, pickup: string, destination: string, fare_centavos: ?int, booker_rode: bool, rider_ids: list<int>, pins?: RidePins|null}
     */
    public function rideData(): array
    {
        $fareCentavos = null;
        if ($this->has('fare')) {
            [$pesos, $centavos] = explode('.', (string) $this->string('fare')) + [1 => '0'];
            $fareCentavos = (int) $pesos * 100 + (int) str_pad($centavos, 2, '0');
        }

        return [
            'provider' => (string) $this->string('provider'),
            'provider_name' => $this->validated('provider_name'),
            'pickup' => (string) $this->string('pickup'),
            'destination' => (string) $this->string('destination'),
            'fare_centavos' => $fareCentavos,
            'booker_rode' => $this->boolean('booker_rode'),
            'rider_ids' => array_values(array_map(intval(...), $this->array('rider_ids'))),
            ...($this->has('pins') ? ['pins' => $this->pins()] : []),
        ];
    }
}
