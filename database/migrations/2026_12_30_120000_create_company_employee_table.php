<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
| One employee, several companies (owner, 2026-12-30: "some employees work at multiple places").
|
| company_employee holds EVERY company an employee belongs to, each with its own department, and marks one as
| primary (the main company). employees.company_id / department_id stay as they are and always mirror the
| primary row, so everything that reads one company (the integration API, older code, exports) keeps working.
|
| Backfilled: one primary row per employee who has a company today.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('company_employee', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('tenant_id')->nullable()->index();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->foreignId('company_id')->constrained();
            $table->foreignId('department_id')->nullable()->constrained();
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
            $table->unique(['employee_id', 'company_id']);
            $table->index(['company_id', 'department_id']);
        });

        DB::statement('INSERT INTO company_employee (tenant_id, employee_id, company_id, department_id, is_primary, created_at, updated_at)
            SELECT tenant_id, id, company_id, department_id, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP FROM employees WHERE company_id IS NOT NULL');
    }

    public function down(): void
    {
        Schema::dropIfExists('company_employee');
    }
};
