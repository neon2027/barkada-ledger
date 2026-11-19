<?php

namespace App\NativeComponents;

use Illuminate\View\View;
use Native\Mobile\Edge\NativeComponent;

class BarkadaLedger extends NativeComponent
{
    public int $reloadCount = 0;

    public function reloadDashboard(): void
    {
        $this->reloadCount++;
    }

    public function render(): View
    {
        return view('native.barkada-ledger', ['dashboardUrl' => $this->dashboardUrl()]);
    }

    private function dashboardUrl(): ?string
    {
        $origin = config('nativephp.web_url');

        if (! is_string($origin) || ! filter_var($origin, FILTER_VALIDATE_URL)) {
            return null;
        }

        $originParts = parse_url($origin);

        if ($originParts === false
            || ($originParts['scheme'] ?? null) !== 'https'
            || ($originParts['path'] ?? '/') !== '/'
            || isset($originParts['user'])
            || isset($originParts['pass'])
            || isset($originParts['query'])
            || isset($originParts['fragment'])) {
            return null;
        }

        $parameters = $this->reloadCount > 0 ? ['mobile_reload' => $this->reloadCount] : [];

        return rtrim($origin, '/').route('dashboard', $parameters, absolute: false);
    }
}
