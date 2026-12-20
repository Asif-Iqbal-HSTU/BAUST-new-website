<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Office members can be hidden from the public office page without deleting them
 * (Admin > Offices > Hide / Unhide). The Office of the Registrar list is shortened
 * to end before the drivers: the drivers and everyone listed after them are hidden.
 */
return new class extends Migration
{
    /** Registrar office staff hidden from the public page, from the first driver down. */
    private const HIDDEN_REGISTRAR_STAFF = [
        'Abdul Khalek', 'Md. Abdur Razzaque', 'Md. Sajadul Islam', 'Sgt. Md. Entefar Rahman (Retd)',
        'Sgt. Mohammad Mokaddes Ali (Retd)', 'Siddiqur Rahman', 'Md. Jomshed Ali', 'Md. Shamim Parvaje',
        'Md. Feroz Mondol', 'Md.Nazmul', 'Mohammed Ali', 'Md.Taleb', 'Md. Fazlul Hoque', 'Md. Mostofa Mondol',
        'Md. Rashidul Haque', 'Md. Shakil Molla', 'Md. Mominul Hoque', 'Md. Al-Amin', 'Md. Sakim',
        'Md. Mizanur Rahman', 'Md. Jahangir Alam', 'Md. Mamunur Rashid', 'Md. Wasim', 'Md. Hafijul Haque',
        'Md. Golam Mostafa', 'Md. Mohubar Rahman',
    ];

    public function up(): void
    {
        Schema::table('office_members', function (Blueprint $table) {
            $table->boolean('is_hidden')->default(false)->after('order');
        });

        DB::table('office_members')
            ->where('office', 'registrar')
            ->whereIn('name', self::HIDDEN_REGISTRAR_STAFF)
            ->update(['is_hidden' => true]);
    }

    public function down(): void
    {
        Schema::table('office_members', function (Blueprint $table) {
            $table->dropColumn('is_hidden');
        });
    }
};
