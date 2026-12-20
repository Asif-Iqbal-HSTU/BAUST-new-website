<?php

use App\Models\IqacEvent;
use App\Models\IqacNotice;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * IQAC events and notices open on their own pages, like department events:
 * each gets a slug, details text, an image and an attachment (notices also a
 * date). Existing rows get slugs made from their titles.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('iqac_events', function (Blueprint $table) {
            $table->string('slug')->nullable()->unique()->after('title');
            $table->longText('body')->nullable()->after('slug');
            $table->string('image')->nullable()->after('body');
            $table->string('attachment')->nullable()->after('image');
        });

        Schema::table('iqac_notices', function (Blueprint $table) {
            $table->string('date_label', 100)->nullable()->after('text');
            $table->string('slug')->nullable()->unique()->after('date_label');
            $table->longText('body')->nullable()->after('slug');
            $table->string('image')->nullable()->after('body');
            $table->string('attachment')->nullable()->after('image');
        });

        foreach ([[IqacEvent::class, 'iqac_events', 'title'], [IqacNotice::class, 'iqac_notices', 'text']] as [$model, $table, $titleColumn]) {
            DB::table($table)->orderBy('order')->orderBy('id')->get(['id', $titleColumn])->each(
                fn ($row) => DB::table($table)->where('id', $row->id)->update(['slug' => $model::uniqueSlug((string) $row->{$titleColumn}, $row->id)])
            );
        }
    }

    public function down(): void
    {
        Schema::table('iqac_events', function (Blueprint $table) {
            $table->dropUnique(['slug']);
            $table->dropColumn(['slug', 'body', 'image', 'attachment']);
        });
        Schema::table('iqac_notices', function (Blueprint $table) {
            $table->dropUnique(['slug']);
            $table->dropColumn(['date_label', 'slug', 'body', 'image', 'attachment']);
        });
    }
};
