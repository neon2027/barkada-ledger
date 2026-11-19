<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ride_shares', function (Blueprint $table): void {
            $table->unsignedInteger('offset_centavos')->default(0);
        });

        Schema::create('ride_payment_offsets', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('first_share_id')->constrained('ride_shares')->cascadeOnDelete();
            $table->foreignId('second_share_id')->constrained('ride_shares')->cascadeOnDelete();
            $table->foreignId('applied_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('amount_centavos');
            $table->timestamp('created_at');
            $table->unique(['first_share_id', 'second_share_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ride_payment_offsets');

        Schema::table('ride_shares', function (Blueprint $table): void {
            $table->dropColumn('offset_centavos');
        });
    }
};
