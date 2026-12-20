<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Office staff can be grouped into named sections on the public office page
 * (Admin > Offices > Edit > Section). The Admission Office is split into its
 * two sections.
 */
return new class extends Migration
{
    private const ADMISSION_SECTIONS = [
        'Admission, Registration and Info Sec' => [
            'Md. Shah Alam', 'Syed Fokhrul Islam', 'Md. Emdadul Haque', 'Md. Sakim',
        ],
        'Counselling & Academic Support Sec' => [
            'Md. Iqbal Mahmud', 'Sabrina Sultana Sinthi', 'Julfiker Ali', 'Shaiid Sadakatul Bari',
            'Mst. Rashida Begum',
        ],
    ];

    public function up(): void
    {
        Schema::table('office_members', function (Blueprint $table) {
            $table->string('section')->nullable()->after('tier');
        });

        foreach (self::ADMISSION_SECTIONS as $section => $names) {
            DB::table('office_members')
                ->where('office', 'admission-office')
                ->whereIn('name', $names)
                ->update(['section' => $section]);
        }
    }

    public function down(): void
    {
        Schema::table('office_members', function (Blueprint $table) {
            $table->dropColumn('section');
        });
    }
};
