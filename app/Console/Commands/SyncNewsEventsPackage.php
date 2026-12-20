<?php

namespace App\Console\Commands;

use App\Models\Department;
use App\Models\Notice;
use App\Models\NoticeCategory;
use App\Models\NoticeFile;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Imports a prepared "news & events" package (events.json + images/ +
 * clippings/) into the notices archive.
 *
 *  - "create" items become new notices (skipped when a notice with the same
 *    title already exists, so the command is safe to run more than once).
 *    Their gallery photos become the notice's photo gallery (notice_files),
 *    editable in the admin form like any other notice's photos.
 *  - "update" items add categories and press coverage to existing notices
 *    (coverage rows whose URL or clipping is already present are skipped).
 *
 * Usage: php artisan notices:sync-events /path/to/website-sync --dry-run
 */
class SyncNewsEventsPackage extends Command
{
    protected $signature = 'notices:sync-events
        {dir : Folder containing events.json, images/ and clippings/}
        {--dry-run : Show what would change without writing anything}
        {--author=Public Relations Officer : Author name stored on new notices}';

    protected $description = 'Create missing News & Events notices and attach press coverage from a prepared package';

    private bool $dry = false;

    public function handle(): int
    {
        $dir = rtrim($this->argument('dir'), '/\\');
        $this->dry = (bool) $this->option('dry-run');

        $manifest = $dir . '/events.json';
        if (! is_file($manifest)) {
            $this->error("events.json not found in {$dir}");
            return self::FAILURE;
        }
        $data = json_decode(file_get_contents($manifest), true);
        if (! is_array($data) || ! isset($data['create'], $data['update'])) {
            $this->error('events.json must contain "create" and "update" arrays.');
            return self::FAILURE;
        }

        $categories = NoticeCategory::pluck('id', 'slug');
        $departments = Department::pluck('slug')->all();

        $missing = [];
        foreach ($data['create'] as $item) {
            foreach (array_merge($this->paths($item), $this->clippingPaths($item['coverages'] ?? [])) as $rel) {
                if (! is_file($dir . '/' . $rel)) {
                    $missing[] = $rel;
                }
            }
        }
        foreach ($data['update'] as $item) {
            foreach ($this->clippingPaths($item['coverages'] ?? []) as $rel) {
                if (! is_file($dir . '/' . $rel)) {
                    $missing[] = $rel;
                }
            }
        }
        if ($missing) {
            $this->error('Missing files in package: ' . implode(', ', array_unique($missing)));
            return self::FAILURE;
        }

        $created = $skipped = $updated = $coverageAdded = 0;

        foreach ($data['create'] as $item) {
            if (Notice::where('title', $item['title'])->exists()) {
                $this->line("<comment>skip</comment>   {$item['title']} (already exists)");
                $skipped++;
                continue;
            }

            $catIds = $this->categoryIds($item['categories'] ?? [], $categories);
            $dept = $item['department'] ?? null;
            if ($dept && ! in_array($dept, $departments, true)) {
                $this->warn("  unknown department '{$dept}' for '{$item['title']}', storing without department");
                $dept = null;
            }

            $this->line("<info>create</info> {$item['published_at']}  {$item['title']}");
            if ($this->dry) {
                $coverageAdded += count($item['coverages'] ?? []);
                $created++;
                continue;
            }

            DB::transaction(function () use ($item, $catIds, $dept, $dir, &$coverageAdded) {
                $slug = $this->uniqueSlug($item['title'], $item['key'] ?? null);
                $folder = 'notices/events/' . $slug;

                $cover = null;
                if (! empty($item['cover'])) {
                    $cover = $this->store($dir . '/' . $item['cover'], $folder);
                }
                $gallery = [];
                foreach ($item['gallery'] ?? [] as $rel) {
                    $gallery[] = $this->store($dir . '/' . $rel, $folder);
                }

                // Photos go in the notice's gallery; only an install without that table
                // falls back to placing them in the text.
                $useGallery = Schema::hasTable('notice_files');

                $notice = Notice::create([
                    'title' => $item['title'],
                    'slug' => $slug,
                    'content' => $this->content($item['body'] ?? [], $useGallery ? [] : $gallery, $item['title']),
                    'excerpt' => Str::limit($item['body'][0] ?? '', 300),
                    'attachment' => $cover,
                    'attachment_type' => $cover ? strtolower(pathinfo($cover, PATHINFO_EXTENSION)) : null,
                    'author' => $this->option('author'),
                    'department' => $dept,
                    'location' => $item['location'] ?? null,
                    'chief_guest' => $item['chief_guest'] ?? null,
                    'chairperson' => $item['chairperson'] ?? null,
                    'is_pinned' => false,
                    'is_active' => true,
                    'published_at' => $item['published_at'],
                ]);
                $notice->categories()->sync($catIds);
                if ($useGallery) {
                    foreach ($gallery as $i => $src) {
                        $notice->files()->create([
                            'kind' => NoticeFile::PHOTO,
                            'path' => $src,
                            'name' => basename($src),
                            'extension' => strtolower(pathinfo($src, PATHINFO_EXTENSION)),
                            'size' => Storage::disk('public')->size(substr($src, strlen('/storage/'))),
                            'order' => $i,
                        ]);
                    }
                }
                $coverageAdded += $this->addCoverages($notice, $item['coverages'] ?? [], $dir);
            });
            $created++;
        }

        foreach ($data['update'] as $item) {
            $notice = Notice::where('slug', $item['slug'])->first();
            if (! $notice) {
                $this->warn("missing  {$item['slug']} (not found, skipped)");
                continue;
            }
            $this->line("<info>update</info> {$notice->title}");
            $catIds = $this->categoryIds($item['add_categories'] ?? [], $categories);
            if ($this->dry) {
                $coverageAdded += count($this->newCoverages($notice, $item['coverages'] ?? []));
                $updated++;
                continue;
            }
            DB::transaction(function () use ($notice, $item, $catIds, $dir, &$coverageAdded) {
                if ($catIds) {
                    $notice->categories()->syncWithoutDetaching($catIds);
                }
                $coverageAdded += $this->addCoverages($notice, $item['coverages'] ?? [], $dir);
            });
            $updated++;
        }

        $prefix = $this->dry ? '[dry run] would have ' : '';
        $this->newLine();
        $this->info("{$prefix}created {$created}, skipped {$skipped} existing, updated {$updated}, added {$coverageAdded} press coverage entries.");

        return self::SUCCESS;
    }

    /** @return string[] package-relative image paths of a create item */
    private function paths(array $item): array
    {
        return array_values(array_filter(array_merge([$item['cover'] ?? null], $item['gallery'] ?? [])));
    }

    /** @return string[] package-relative clipping paths */
    private function clippingPaths(array $coverages): array
    {
        return array_values(array_filter(array_map(fn ($c) => $c['clipping'] ?? null, $coverages)));
    }

    private function categoryIds(array $slugs, $categories): array
    {
        $ids = [];
        foreach ($slugs as $slug) {
            if (isset($categories[$slug])) {
                $ids[] = $categories[$slug];
            } else {
                $this->warn("  unknown category '{$slug}', ignored");
            }
        }
        return $ids;
    }

    private function uniqueSlug(string $title, ?string $fallback): string
    {
        $base = Str::slug($title) ?: Str::slug((string) $fallback) ?: 'news-event';
        $base = Str::limit($base, 180, '');
        $slug = $base;
        $n = 1;
        while (Notice::where('slug', $slug)->exists()) {
            $slug = $base . '-' . $n++;
        }
        return $slug;
    }

    /** Copy a package file into the public disk; returns its /storage URL. */
    private function store(string $absPath, string $folder): string
    {
        $name = basename($absPath);
        Storage::disk('public')->putFileAs($folder, new \Illuminate\Http\File($absPath), $name);
        return '/storage/' . $folder . '/' . $name;
    }

    private function content(array $paragraphs, array $gallery, string $title): string
    {
        $html = '';
        foreach ($paragraphs as $p) {
            $html .= '<p>' . e($p) . '</p>';
        }
        if ($gallery) {
            $alt = e($title);
            $html .= '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-top:16px">';
            foreach ($gallery as $src) {
                $html .= '<a href="' . e($src) . '" target="_blank" rel="noopener">'
                    . '<img src="' . e($src) . '" alt="' . $alt . '" loading="lazy" style="width:100%;height:180px;object-fit:cover;border-radius:8px;margin:0">'
                    . '</a>';
            }
            $html .= '</div>';
        }
        return $html;
    }

    /** Coverage rows not yet attached (matched by URL, or by clipping source file). */
    private function newCoverages(Notice $notice, array $coverages): array
    {
        $existing = $notice->pressCoverages()->get(['url', 'remarks']);
        $urls = $existing->pluck('url')->filter()->map(fn ($u) => rtrim($u, '/'))->all();
        $remarks = $existing->pluck('remarks')->filter()->all();

        return array_values(array_filter($coverages, function ($c) use ($urls, $remarks) {
            if (! empty($c['url']) && in_array(rtrim($c['url'], '/'), $urls, true)) {
                return false;
            }
            if (empty($c['url']) && ! empty($c['clipping']) && in_array($this->clipRemark($c['clipping']), $remarks, true)) {
                return false;
            }
            return true;
        }));
    }

    private function clipRemark(string $clipping): string
    {
        return 'Imported clipping: ' . basename($clipping);
    }

    private function addCoverages(Notice $notice, array $coverages, string $dir): int
    {
        $order = (int) $notice->pressCoverages()->max('order');
        $added = 0;
        foreach ($this->newCoverages($notice, $coverages) as $c) {
            $clip = null;
            if (! empty($c['clipping'])) {
                $clip = $this->store($dir . '/' . $c['clipping'], 'press-coverage/' . $notice->slug);
            }
            $notice->pressCoverages()->create([
                'newspaper_name' => $c['newspaper_name'],
                'url' => $c['url'] ?? null,
                'clipping_file' => $clip,
                'published_date' => $c['published_date'] ?? null,
                'remarks' => ! empty($c['clipping']) ? $this->clipRemark($c['clipping']) : null,
                'order' => ++$order,
            ]);
            $added++;
        }
        return $added;
    }
}
