<?php

return [
    'app_id' => env('NATIVEPHP_APP_ID', 'com.barkadaledger.app'),
    'start_url' => '/',

    // Set this to the public HTTPS origin of the hosted Barkada Ledger app.
    'web_url' => null,

    // The mobile app connects to the web server over HTTPS. It needs none of its .env values.
    'cleanup_env_keys' => ['*'],

    'cleanup_exclude_files' => [
        '.env.*',
        '.agents',
        '.aws',
        '.codex',
        '.junie',
        '.zed',
        'bootstrap/ssr',
        'database/*.sqlite*',
        'native',
        'public/build',
        'public/hot',
        'storage/app',
        'storage/*.key',
    ],
];
