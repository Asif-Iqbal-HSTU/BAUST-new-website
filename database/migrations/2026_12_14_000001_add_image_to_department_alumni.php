<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The live department_alumni table predates its migration and has `photo` (and
 * `company`) where the code expects `image`, so every save from the admin failed
 * with "Unknown column 'image'". Add the column and carry any photos over;
 * `photo` and `company` stay (the DBA alumni page still reads `company`).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('department_alumni') || Schema::hasColumn('department_alumni', 'image')) {
            return;
        }
        Schema::table('department_alumni', function (Blueprint $table) {
            $table->string('image', 500)->nullable()->after('organization');
        });
        if (Schema::hasColumn('department_alumni', 'photo')) {
            DB::table('department_alumni')->whereNotNull('photo')->update(['image' => DB::raw('photo')]);
        }
    }

    public function down(): void
    {
        // The column is what the application expects; leave it in place.
    }
};
