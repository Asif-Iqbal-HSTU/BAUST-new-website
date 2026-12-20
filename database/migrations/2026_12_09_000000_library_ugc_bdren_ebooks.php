<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * E-Resources tab: a "UGC-BdREN Ebooks" card (Wiley, Taylor and Francis,
 * Springer Nature) above the Wiley card. The stored library page gets the
 * shipped title and list unless it already has them.
 */
return new class extends Migration
{
    private const KEY = 'library.central-library';

    public function up(): void
    {
        $shipped = json_decode(file_get_contents(database_path('data/site_pages/'.self::KEY.'.json')), true)['content']['e_resources'];

        $this->apply(function (array $e) use ($shipped) {
            $e['ugc_ebooks_title'] ??= $shipped['ugc_ebooks_title'];
            $e['ugc_ebooks'] ??= $shipped['ugc_ebooks'];

            // Keep the new fields just before the Wiley card's fields so the admin form shows them in page order.
            $ordered = [];
            foreach ($e as $k => $v) {
                if ($k === 'wiley_title') {
                    $ordered['ugc_ebooks_title'] = $e['ugc_ebooks_title'];
                    $ordered['ugc_ebooks'] = $e['ugc_ebooks'];
                }
                $ordered[$k] = $v;
            }

            return $ordered;
        });
    }

    public function down(): void
    {
        $this->apply(function (array $e) {
            unset($e['ugc_ebooks_title'], $e['ugc_ebooks']);

            return $e;
        });
    }

    private function apply(callable $change): void
    {
        $page = DB::table('site_pages')->where('key', self::KEY)->first();
        if (! $page) {
            return;
        }

        $content = json_decode($page->content, true) ?: [];
        if (! isset($content['e_resources'])) {
            return;
        }
        $content['e_resources'] = $change($content['e_resources']);

        DB::table('site_pages')->where('id', $page->id)->update([
            'content' => json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'updated_at' => now(),
        ]);
    }
};
