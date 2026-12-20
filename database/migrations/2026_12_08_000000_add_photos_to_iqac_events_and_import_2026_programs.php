<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * IQAC events get a photo gallery (a list of image paths besides the cover
 * image), and the IQAC programs of January–December 2026 are imported from
 * database/data/iqac_events_2026.json: title, real event date (taken from each
 * post's text, not the Facebook post date), details and photos (shipped in
 * public/images/iqac/events/2026). The first photo is the cover.
 *
 * The six-day orientation of Jan 22–29, 2026 is already on the site, so that
 * row is filled in rather than duplicated (only where nobody has written its
 * details yet). Imported events are listed newest first, ahead of the
 * existing ones, which keep their order among themselves.
 */
return new class extends Migration
{
    /** The event that already exists on the site, matched by its slug. */
    private const EXISTING = ['orientation-jan-closing' => 'orientation-training-program-for-newly-recruited-faculty-members-officers-and-st'];

    public function up(): void
    {
        Schema::table('iqac_events', function (Blueprint $table) {
            $table->json('photos')->nullable()->after('image');
        });

        $events = json_decode(file_get_contents(database_path('data/iqac_events_2026.json')), true);
        $now = now();

        DB::transaction(function () use ($events, $now) {
            $touched = [];
            foreach ($events as $e) {
                [$cover, $gallery] = [$e['photos'][0] ?? null, array_slice($e['photos'], 1)];
                $fields = ['body' => $e['body'], 'image' => $cover, 'photos' => json_encode($gallery, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)];

                $existing = isset(self::EXISTING[$e['key']])
                    ? DB::table('iqac_events')->where('slug', self::EXISTING[$e['key']])->first()
                    : DB::table('iqac_events')->where('title', $e['title'])->first();

                if ($existing) {
                    if (blank($existing->body) && blank($existing->image)) {
                        DB::table('iqac_events')->where('id', $existing->id)->update($fields + ['updated_at' => $now]);
                    }
                    $touched[] = $existing->id;

                    continue;
                }

                $touched[] = DB::table('iqac_events')->insertGetId($fields + [
                    'date_label' => $e['date_label'],
                    'title' => $e['title'],
                    'slug' => $this->uniqueSlug($e['slug'] ?? $e['title']), // Bangla titles carry an English slug
                    'order' => 0,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            // The JSON is newest first: those rows lead, then everything else in its old order.
            $rest = DB::table('iqac_events')->whereNotIn('id', $touched)->orderBy('order')->orderBy('id')->pluck('id')->all();
            foreach ([...$touched, ...$rest] as $i => $id) {
                DB::table('iqac_events')->where('id', $id)->update(['order' => $i]);
            }
        });
    }

    public function down(): void
    {
        $events = json_decode(file_get_contents(database_path('data/iqac_events_2026.json')), true);
        $titles = collect($events)->reject(fn ($e) => isset(self::EXISTING[$e['key']]))->pluck('title');
        DB::table('iqac_events')->whereIn('title', $titles)->where('image', 'like', '/images/iqac/events/2026/%')->delete();
        DB::table('iqac_events')->whereIn('slug', array_values(self::EXISTING))->where('image', 'like', '/images/iqac/events/2026/%')
            ->update(['body' => null, 'image' => null]);

        Schema::table('iqac_events', function (Blueprint $table) {
            $table->dropColumn('photos');
        });
    }

    /** Same rule as HasIqacPage::uniqueSlug, kept here so the migration doesn't depend on the model. */
    private function uniqueSlug(string $title): string
    {
        $base = Str::limit(Str::slug($title), 80, '') ?: 'event';
        $slug = $base;
        for ($n = 2; DB::table('iqac_events')->where('slug', $slug)->exists(); $n++) {
            $slug = $base.'-'.$n;
        }

        return $slug;
    }
};
