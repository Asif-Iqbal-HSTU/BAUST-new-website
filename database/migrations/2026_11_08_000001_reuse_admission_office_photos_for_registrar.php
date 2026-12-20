<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Four Office of the Registrar staff were added without photos but also work in
 * the Admission Office, whose records have them. Reuse those photos; anyone who
 * already has a photo is left alone.
 */
return new class extends Migration
{
    /** Registrar name => photo from the Admission Office record. */
    private const PHOTOS = [
        'Sayed Fakrul Islam' => '/images/offices/admission-office/3.jpeg',   // "Syed Fokhrul Islam" there
        'Md. Emdadul Haque' => '/images/offices/admission-office/4.jpeg',
        'Julfiker Ali' => '/images/offices/admission-office/7.jpeg',
        'Md. Sakim' => '/images/offices/admission-office/md-sakim.jpeg',
    ];

    public function up(): void
    {
        foreach (self::PHOTOS as $name => $photo) {
            DB::table('office_members')
                ->where('office', 'registrar')
                ->where('name', $name)
                ->where(fn ($q) => $q->whereNull('photo')->orWhere('photo', ''))
                ->update(['photo' => $photo]);
        }
    }

    public function down(): void
    {
        foreach (self::PHOTOS as $name => $photo) {
            DB::table('office_members')
                ->where('office', 'registrar')
                ->where('name', $name)
                ->where('photo', $photo)
                ->update(['photo' => null]);
        }
    }
};
