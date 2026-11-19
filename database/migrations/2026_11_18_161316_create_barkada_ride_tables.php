<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('barkadas', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->restrictOnDelete();
            $table->string('name', 100);
            $table->text('invite_code');
            $table->char('invite_code_digest', 64)->unique();
            $table->timestamps();
        });

        Schema::create('barkada_user', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('barkada_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['barkada_id', 'user_id']);
        });

        Schema::create('outings', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('barkada_id')->constrained()->cascadeOnDelete();
            $table->string('name', 100);
            $table->date('outing_date');
            $table->timestamps();
            $table->index(['barkada_id', 'outing_date', 'id']);
        });

        Schema::create('rides', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('outing_id')->constrained()->cascadeOnDelete();
            $table->foreignId('booker_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('provider', 20);
            $table->string('pickup');
            $table->string('destination');
            $table->unsignedInteger('fare_centavos');
            $table->timestamps();
        });

        Schema::create('ride_shares', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('ride_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('amount_centavos');
            $table->boolean('is_booker_share');
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->unique(['ride_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ride_shares');
        Schema::dropIfExists('rides');
        Schema::dropIfExists('outings');
        Schema::dropIfExists('barkada_user');
        Schema::dropIfExists('barkadas');
    }
};
