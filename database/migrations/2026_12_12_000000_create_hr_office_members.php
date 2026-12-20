<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Staff of the new HR Office (OfficeMember::offices() 'hr-office').
 *
 * - Dhiraj Chandra Barman moves from ICT Wing & Archive to the HR Office as HRO.
 * - The Additional Director (HR), Sgt Kazi ATM Tarik Alam and Md. Arif Hossain are
 *   listed in the HR Office and stay on the Office of the Registrar page as well
 *   (as Admission Office staff do).
 */
return new class extends Migration
{
    /** Registrar office staff also listed in the HR Office: name => [tier, order]. */
    private const FROM_REGISTRAR = [
        'Md. Atiqur Rahman' => [1, 1],              // Additional Director (HR): head of office
        'Sgt Kazi ATM Tarik Alam (Retd)' => [4, 2],
        'Md. Arif Hossain' => [4, 3],
    ];

    public function up(): void
    {
        DB::table('office_members')
            ->where('office', 'ict-wing-archive')->where('name', 'Dhiraj Chandra Barman')
            ->update(['office' => 'hr-office', 'designation' => 'HRO', 'tier' => 4, 'order' => 1, 'section' => null, 'updated_at' => now()]);

        $columns = array_diff(Schema::getColumnListing('office_members'), ['id']);
        foreach (self::FROM_REGISTRAR as $name => [$tier, $order]) {
            $source = DB::table('office_members')->where('office', 'registrar')->where('name', $name)->first();
            if (! $source || DB::table('office_members')->where('office', 'hr-office')->where('name', $name)->exists()) {
                continue;
            }
            $row = array_intersect_key((array) $source, array_flip($columns));
            DB::table('office_members')->insert(array_merge($row, [
                'office' => 'hr-office', 'tier' => $tier, 'order' => $order, 'section' => null,
                'created_at' => now(), 'updated_at' => now(),
            ] + (in_array('is_hidden', $columns, true) ? ['is_hidden' => false] : [])));
        }
    }

    public function down(): void
    {
        DB::table('office_members')->where('office', 'hr-office')->whereIn('name', array_keys(self::FROM_REGISTRAR))->delete();
        DB::table('office_members')
            ->where('office', 'hr-office')->where('name', 'Dhiraj Chandra Barman')
            ->update(['office' => 'ict-wing-archive', 'designation' => 'Assistant Server Security Engineer', 'order' => 3]);
    }
};
