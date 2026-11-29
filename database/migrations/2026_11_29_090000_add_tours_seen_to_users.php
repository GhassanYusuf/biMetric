<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The guided tours a person has finished or skipped (owner, 2026-11-29: a step-by-step guide once a person
 * signs in — a menu tour, then a guide per main page). On the user, not in the browser, so a tour does not come
 * back on another computer. JSON list of tour keys: ["menu", "employees", …].
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->text('tours_seen')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('tours_seen');
        });
    }
};
