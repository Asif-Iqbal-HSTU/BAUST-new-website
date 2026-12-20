<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The CSE syllabus PDFs live in public/Departments/cse/Curriculum/, but the seed
 * (2026_09_14_000002) linked them as /departments/cse/curriculum/. That only works
 * on a case-insensitive file system; on the Linux server both links were 404s.
 * Rows an admin has since changed are left alone.
 */
return new class extends Migration
{
    private const FILES = [
        'B_Sc_-Engineering-in-CSE-Syllabus_20191.pdf',
        'B_Sc_-Engineering-in-CSE-Syllabus_2015.pdf.pdf',
    ];

    public function up(): void
    {
        foreach (self::FILES as $file) {
            DB::table('department_curricula')
                ->where('file', '/departments/cse/curriculum/'.$file)
                ->update(['file' => '/Departments/cse/Curriculum/'.$file]);
        }
    }

    public function down(): void
    {
        foreach (self::FILES as $file) {
            DB::table('department_curricula')
                ->where('file', '/Departments/cse/Curriculum/'.$file)
                ->update(['file' => '/departments/cse/curriculum/'.$file]);
        }
    }
};
