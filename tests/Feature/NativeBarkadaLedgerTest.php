<?php

use App\NativeComponents\BarkadaLedger;
use Inertia\Testing\AssertableInertia;
use Native\Mobile\Concerns\CleansEnvFile;
use Native\Mobile\Testing\Native;

test('the home page still shows the web welcome screen in an ordinary browser', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('welcome'));
});

test('the native launch screen opens the hosted dashboard in a sandboxed webview', function (string $platform) {
    config(['nativephp.web_url' => 'https://ledger.example.test/']);

    Native::visit(config('nativephp.start_url'), platform: $platform)
        ->assertScreen(BarkadaLedger::class)
        ->assertElement('webview', fn (array $node): bool => $node['props']['src'] === 'https://ledger.example.test/dashboard'
            && $node['props']['javascript'] === true
            && $node['props']['dom_storage'] === true
            && empty($node['props']['php']))
        ->tap('Reload dashboard')
        ->assertElement('webview', fn (array $node): bool => $node['props']['src'] === 'https://ledger.example.test/dashboard?mobile_reload=1');
})->with(['ios', 'android']);

test('the native launch screen requires a plain HTTPS server origin', function (?string $origin) {
    config(['nativephp.web_url' => $origin]);

    Native::visit(config('nativephp.start_url'))
        ->assertSee('This build needs the HTTPS address of your Barkada Ledger server.')
        ->assertMissingElement('webview');
})->with([
    'absent' => [null],
    'insecure' => ['http://ledger.example.test'],
    'credentials' => ['https://user:password@ledger.example.test'],
    'path' => ['https://ledger.example.test/login'],
    'query' => ['https://ledger.example.test?redirect=elsewhere'],
    'fragment' => ['https://ledger.example.test/#login'],
]);

test('the mobile build strips every environment variable from the bundled server environment file', function () {
    $cleaner = new class
    {
        use CleansEnvFile {
            cleanEnvFile as public;
        }
    };

    $envFile = tempnam(sys_get_temp_dir(), 'barkada-env-');

    try {
        file_put_contents($envFile, "APP_KEY=server-key\nMAPS_API_KEY=server-maps-key\nMAIL_PASSWORD=\"first line\nsecond line\"\n");

        $cleaner->cleanEnvFile($envFile);

        expect(file_get_contents($envFile))->toBe('');
    } finally {
        unlink($envFile);
    }
});
