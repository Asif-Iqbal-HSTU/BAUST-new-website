<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The Central Library's membership procedure now follows the library's own
 * text (docs/library/membership policy.txt): online registration on
 * library.baust.edu.bd, email verification, and a photograph sent by email.
 *
 * Only the procedure itself (description, steps, note, flowchart) is replaced
 * in the live page; the badge, heading, account card and every other section
 * keep whatever the library admin has saved.
 */
return new class extends Migration
{
    private const KEY = 'library.central-library';

    private const PROCEDURE_FIELDS = ['description', 'steps', 'note_title', 'note_text', 'flowchart_label', 'flowchart_phases'];

    public function up(): void
    {
        $shipped = json_decode(file_get_contents(database_path('data/site_pages/'.self::KEY.'.json')), true);
        $membership = $shipped['content']['membership'];

        $this->apply(fn (array $current) => array_merge(
            $current,
            array_intersect_key($membership, array_flip(self::PROCEDURE_FIELDS)),
        ));
    }

    public function down(): void
    {
        $this->apply(fn (array $current) => array_merge(
            array_diff_key($current, array_flip(['note_title', 'note_text', 'flowchart_label', 'flowchart_phases'])),
            [
                'description' => 'Becoming a member of the BAUST Central Library allows you to borrow physical resources, access digital e-resource kiosks, and utilize the study cubicles.',
                'steps' => [
                    ['title' => 'Automatic Registration', 'description' => 'All students, faculty members, and officers are automatically registered upon admission or onboarding by the library administration.'],
                    ['title' => 'Semester Course Validation', 'description' => 'Student library membership validity is dynamically extended each semester, dependent upon valid registration of academic courses.'],
                    ['title' => 'University Smart Card ID', 'description' => 'Smart Cards serve as the official library barcode access key. Borrowing requires verification at the circulation counter.'],
                ],
            ],
        ));
    }

    /** Rewrite the membership section of the saved page (no row yet = the shipped JSON is used as-is). */
    private function apply(callable $change): void
    {
        $page = DB::table('site_pages')->where('key', self::KEY)->first();
        if (! $page) {
            return;
        }

        $content = json_decode($page->content, true) ?: [];
        $content['membership'] = $change($content['membership'] ?? []);

        DB::table('site_pages')->where('id', $page->id)->update([
            'content' => json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'updated_at' => now(),
        ]);
    }
};
