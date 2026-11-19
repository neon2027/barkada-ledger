<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRidePaymentRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'paid' => ['required', 'boolean'],
            'expected_centavos' => ['sometimes', 'required', 'integer', 'min:1'],
        ];
    }
}
