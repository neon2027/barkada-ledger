<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('rides', function (Blueprint $table): void {
            $table->dateTime('ride_at')->nullable();
            $table->string('import_key', 80)->nullable()->unique();
        });
    }

    public function down(): void
    {
        Schema::table('rides', function (Blueprint $table): void {
            $table->dropUnique(['import_key']);
            $table->dropColumn(['ride_at', 'import_key']);
        });
    }
};
