<?php

namespace App\Http\Responses;

use Inertia\Inertia;
use Inertia\Response;
use Native\Mobile\Edge\Contracts\NativeRouteFallback;

class MobileRouteFallback implements NativeRouteFallback
{
    public function handle(string $componentClass): Response
    {
        return Inertia::render('welcome');
    }
}
