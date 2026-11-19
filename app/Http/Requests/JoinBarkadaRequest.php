<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class JoinBarkadaRequest extends FormRequest
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return ['invite_code' => ['required', 'string', 'alpha_num:ascii', 'size:16']];
    }
}
