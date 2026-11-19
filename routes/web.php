<?php

use App\Http\Controllers\BarkadaController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\OutingController;
use App\Http\Controllers\RideController;
use App\Http\Controllers\RidePaymentController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified', 'cache.headers:private;no_store'])->group(function (): void {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::inertia('guide', 'guide')->name('guide');

    Route::post('barkadas', [BarkadaController::class, 'store'])->name('barkadas.store');
    Route::post('barkadas/join', [BarkadaController::class, 'join'])->middleware('throttle:10,1')->name('barkadas.join');

    Route::prefix('barkadas/{barkada}')->name('barkadas.')->scopeBindings()->middleware('can:view,barkada')->group(function (): void {
        Route::get('/', [BarkadaController::class, 'show'])->name('show');
        Route::patch('invite-code', [BarkadaController::class, 'rotateInvite'])->can('rotateInvite', 'barkada')->name('invite.update');
        Route::post('route-preview', [RideController::class, 'preview'])->middleware('throttle:12,1')->name('route-preview');

        Route::post('outings', [OutingController::class, 'store'])->name('outings.store');
        Route::get('outings/{outing}', [OutingController::class, 'show'])->name('outings.show');
        Route::post('outings/{outing}/rides', [RideController::class, 'store'])->name('outings.rides.store');
        Route::patch('outings/{outing}/rides/{ride}', [RideController::class, 'update'])->can('update', 'ride')->name('outings.rides.update');
        Route::patch('outings/{outing}/rides/{ride}/shares/{share}', [RidePaymentController::class, 'update'])
            ->can('update', 'ride')->name('outings.rides.shares.update');
        Route::post('outings/{outing}/rides/{ride}/shares/{share}/offset', [RidePaymentController::class, 'offset'])
            ->name('outings.rides.shares.offset');
    });
});

require __DIR__.'/settings.php';
