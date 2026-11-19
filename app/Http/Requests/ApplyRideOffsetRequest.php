<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ApplyRideOffsetRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'other_share_id' => ['required', 'integer', 'min:1'],
            'expected_centavos' => ['required', 'integer', 'min:1'],
        ];
    }
}
