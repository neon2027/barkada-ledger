<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreOutingRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'outing_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:1000-01-01'],
        ];
    }
}
