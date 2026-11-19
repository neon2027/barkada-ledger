<?php

use App\NativeComponents\BarkadaLedger;
use Illuminate\Support\Facades\Route;

Route::native('/', BarkadaLedger::class)->name('home');
