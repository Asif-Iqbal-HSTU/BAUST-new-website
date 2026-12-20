<?php

namespace App\Models\Concerns;

use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * An IQAC event or notice that opens on its own public page
 * (/iqac/events/{slug}, /iqac/notices/{slug}). The slug is made from the
 * title when the item is first saved and stays put when the title is edited,
 * so shared links keep working.
 */
trait HasIqacPage
{
    protected static function bootHasIqacPage(): void
    {
        static::saving(function (self $item) {
            // Older migrations create IQAC rows through this model before the slug column exists
            // (only a "yes" is remembered, since the column appears later in the same run).
            static $hasSlug = [];
            $hasSlug[$item->getTable()] ??= Schema::hasColumn($item->getTable(), 'slug') ?: null;
            if ($hasSlug[$item->getTable()] && blank($item->slug)) {
                $item->slug = static::uniqueSlug($item->pageTitle(), $item->getKey());
            }
        });
    }

    public static function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::limit(Str::slug($title), 80, '') ?: 'item';
        $slug = $base;
        for ($n = 2; static::where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists(); $n++) {
            $slug = $base.'-'.$n;
        }

        return $slug;
    }

    /** What the public pages need for a list entry. */
    public function summary(): array
    {
        return [
            'title' => $this->pageTitle(),
            'date' => $this->date_label,
            'slug' => $this->slug,
            'image' => $this->image ?: ($this->photos[0] ?? null),
        ];
    }

    /** Everything the detail page shows. */
    public function page(): array
    {
        return $this->summary() + [
            'body' => $this->body,
            'image' => $this->image,
            'photos' => array_values($this->photos ?? []),
            'attachment' => $this->attachment,
        ];
    }

    abstract public function pageTitle(): string;
}
