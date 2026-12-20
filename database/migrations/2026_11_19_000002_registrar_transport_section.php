<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The Registrar office page gets a Transport Section: the drivers (heavy and
 * light) and bus helpers are listed under their own heading. Admins can move
 * people in or out later (Admin > Offices > Registrar > Edit > Section).
 */
return new class extends Migration
{
    private const SECTION = 'Transport Section';

    public function up(): void
    {
        DB::table('office_members')
            ->where('office', 'registrar')
            ->whereNull('section')
            ->where(fn ($q) => $q->where('designation', 'like', 'Driver%')->orWhere('designation', 'like', 'Bus Helper%'))
            ->update(['section' => self::SECTION]);
    }

    public function down(): void
    {
        DB::table('office_members')->where('office', 'registrar')->where('section', self::SECTION)->update(['section' => null]);
    }
};
