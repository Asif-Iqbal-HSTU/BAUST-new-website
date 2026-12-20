<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The featured "President" card of an alumni association (or society):
 * {name, designation, message, image}. Edited on the department admin's Alumni tab.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('department_societies', function (Blueprint $table) {
            $table->json('president')->nullable()->after('committee');
        });
    }

    public function down(): void
    {
        Schema::table('department_societies', function (Blueprint $table) {
            $table->dropColumn('president');
        });
    }
};
