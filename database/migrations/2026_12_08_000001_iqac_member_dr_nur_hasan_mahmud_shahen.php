<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** IQAC team: Additional Director-2 is shown as Dr. Nur Hasan Mahmud Shahen. */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('iqac_members')->where('name', 'Nur Hasan Mahmud Shahen')->update(['name' => 'Dr. Nur Hasan Mahmud Shahen']);
    }

    public function down(): void
    {
        DB::table('iqac_members')->where('name', 'Dr. Nur Hasan Mahmud Shahen')->update(['name' => 'Nur Hasan Mahmud Shahen']);
    }
};
