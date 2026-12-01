<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
| Restart before every operation (owner, 2026-12-01): "do restart on all devices before any operation" — pushes
| needed a manual restart on several terminals, and now reads do too (DC-052, DC-053, DC-054, DC-036).
|
| ON for every terminal, existing and new, by the owner's choice. It only acts where restarting is CONFIRMED
| for the terminal's model (RestartBeforeOperation), so a model never seen to restart is not restarted
| automatically until one has been.
|
| last_restart_at: the last restart attempt, manual or automatic. Operations within 30 minutes of it do not
| restart again (a clock job and the read a second later restart once).
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('devices', function (Blueprint $table) {
            $table->boolean('restart_before_operations')->default(true);
            $table->timestamp('last_restart_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('devices', function (Blueprint $table) {
            $table->dropColumn(['restart_before_operations', 'last_restart_at']);
        });
    }
};
