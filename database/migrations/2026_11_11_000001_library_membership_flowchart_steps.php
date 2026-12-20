<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The membership flowchart is now drawn by the page from a list of phases and
 * steps instead of a picture. Pages that got the picture version of
 * 2026_11_11_000000 (already run on production) get the steps here and lose
 * the dead image path; pages that already have steps are left alone.
 */
return new class extends Migration
{
    private const KEY = 'library.central-library';

    public function up(): void
    {
        $shipped = json_decode(file_get_contents(database_path('data/site_pages/'.self::KEY.'.json')), true)['content']['membership'];

        $this->apply(function (array $m) use ($shipped) {
            if (array_key_exists('flowchart_image', $m)) {
                unset($m['flowchart_image']);
                $m['flowchart_label'] = $shipped['flowchart_label'];
            }
            $m['flowchart_phases'] ??= $shipped['flowchart_phases'];

            return $m;
        });
    }

    public function down(): void
    {
        $this->apply(function (array $m) {
            unset($m['flowchart_phases']);

            return $m;
        });
    }

    private function apply(callable $change): void
    {
        $page = DB::table('site_pages')->where('key', self::KEY)->first();
        if (! $page) {
            return;
        }

        $content = json_decode($page->content, true) ?: [];
        if (! isset($content['membership'])) {
            return;
        }
        $content['membership'] = $change($content['membership']);

        DB::table('site_pages')->where('id', $page->id)->update([
            'content' => json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'updated_at' => now(),
        ]);
    }
};
