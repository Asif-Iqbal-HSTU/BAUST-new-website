<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Academic Calendar 2026 (Revised), approved 09 Nov 2026: the undergraduate
 * calendar is now shown week by week from data (and the downloadable PDF is
 * generated from the same data by scripts/academic-calendar-pdf.py). Only the
 * `undergraduate_calendar` part of the saved page is replaced.
 */
return new class extends Migration
{
    private const KEY = 'admission.academic-calendar';

    public function up(): void
    {
        $shipped = json_decode(file_get_contents(database_path('data/site_pages/'.self::KEY.'.json')), true)['content'];
        $this->replace($shipped['undergraduate_calendar']);
    }

    public function down(): void
    {
        $this->replace([
            'title' => 'Undergraduate Program — 2026',
            'subtitle' => 'Official academic calendar for undergraduate programs',
            'pdf' => '/images/admission/Academic-Calendar-Undergraduate-2026.pdf',
        ]);
    }

    private function replace(array $calendar): void
    {
        $page = DB::table('site_pages')->where('key', self::KEY)->first();
        if (! $page) {
            return; // no saved row: the page reads the shipped JSON
        }

        $content = json_decode($page->content, true) ?: [];
        $content['undergraduate_calendar'] = $calendar;

        DB::table('site_pages')->where('id', $page->id)->update([
            'content' => json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'updated_at' => now(),
        ]);
    }
};
