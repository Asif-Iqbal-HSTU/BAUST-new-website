<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\OfficeMember;
use App\Models\SitePage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Department Updates: how many website updates each department (and office or
 * section) has had, from the admin_activities log written by NotifyAdminActivity.
 * For the Administration admin and the super admin.
 */
class DepartmentUpdatesController extends Controller
{
    /** Department content tables keyed by department_id; department_members and notices use the slug. */
    private const CONTENT_TABLES = [
        'department_achievements', 'department_activities', 'department_alumni', 'department_curricula',
        'department_galleries', 'department_highlights', 'department_lab_people', 'department_laboratories',
        'department_obes', 'department_online_resources', 'department_researches', 'department_slides',
        'department_societies', 'department_society_members', 'department_stats', 'department_student_voices',
        'department_syllabi',
    ];

    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user->isSuperAdmin() || $user->role === SitePage::SECTIONS['administration']['role'], 403);

        $week = now()->subDays(7);
        $month = now()->subDays(30);

        $counts = DB::table('admin_activities')
            ->selectRaw('area_type, area_key, COUNT(*) as total, SUM(changes_count) as items,
                SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as week,
                SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as month,
                MAX(created_at) as last_at', [$week, $month])
            ->groupBy('area_type', 'area_key')
            ->get()
            ->keyBy(fn ($r) => $r->area_type.':'.$r->area_key);

        $lastBy = DB::table('admin_activities as a')
            ->join(DB::raw('(SELECT area_type, area_key, MAX(id) as id FROM admin_activities GROUP BY area_type, area_key) m'), 'm.id', '=', 'a.id')
            ->get(['a.area_type', 'a.area_key', 'a.user_name'])
            ->keyBy(fn ($r) => $r->area_type.':'.$r->area_key);

        $contentChanged = $this->lastContentChange();

        $departments = Department::orderBy('id')->get(['id', 'slug', 'name', 'short_name', 'updated_at'])
            ->map(function (Department $d) use ($counts, $lastBy, $contentChanged) {
                $c = $counts['department:'.$d->slug] ?? null;
                $content = collect([$contentChanged[$d->slug] ?? null, $d->updated_at?->toDateTimeString()])->filter()->max();

                return [
                    'slug' => $d->slug,
                    'name' => $d->name,
                    'short' => $d->short_name ?: strtoupper($d->slug),
                    'week' => (int) ($c->week ?? 0),
                    'month' => (int) ($c->month ?? 0),
                    'total' => (int) ($c->total ?? 0),
                    'items' => (int) ($c->items ?? 0),
                    'lastAt' => $c->last_at ?? null,
                    'lastBy' => $lastBy['department:'.$d->slug]->user_name ?? null,
                    'contentChangedAt' => $content,
                ];
            })
            ->sortByDesc(fn ($d) => [$d['month'], $d['contentChangedAt']])
            ->values();

        $others = $counts->reject(fn ($r) => $r->area_type === 'department')
            ->map(fn ($r) => [
                'label' => $this->areaLabel($r->area_type, $r->area_key),
                'week' => (int) $r->week,
                'month' => (int) $r->month,
                'total' => (int) $r->total,
                'lastAt' => $r->last_at,
            ])
            ->sortByDesc('month')->values();

        $recent = DB::table('admin_activities')->orderByDesc('created_at')->orderByDesc('id')->limit(30)->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'at' => $r->created_at,
                'who' => $r->user_name,
                'area' => $this->areaLabel($r->area_type, $r->area_key),
                'what' => $this->describe(json_decode($r->summary ?? '[]', true) ?: [], (int) $r->changes_count),
            ]);

        return Inertia::render('Admin/DepartmentUpdates/Index', [
            'departments' => $departments,
            'others' => $others,
            'recent' => $recent,
            'totals' => [
                'week' => $departments->sum('week'),
                'month' => $departments->sum('month'),
                'activeMonth' => $departments->where('month', '>', 0)->count(),
                'count' => $departments->count(),
            ],
            'trackingSince' => DB::table('admin_activities')->min('created_at'),
        ]);
    }

    /** Latest created_at/updated_at of any department content row, per department slug. */
    private function lastContentChange(): array
    {
        $slugs = Department::pluck('slug', 'id');
        $latest = [];
        $bump = function (?string $slug, ?string $at) use (&$latest) {
            if ($slug && $at && ($latest[$slug] ?? '') < $at) {
                $latest[$slug] = $at;
            }
        };

        foreach (array_filter(self::CONTENT_TABLES, fn ($t) => Schema::hasTable($t)) as $table) {
            foreach (DB::table($table)->selectRaw('department_id, MAX(updated_at) as at')->groupBy('department_id')->get() as $r) {
                $bump($slugs[$r->department_id] ?? null, $r->at);
            }
        }
        foreach (['department_members', 'notices'] as $table) {
            foreach (DB::table($table)->whereNotNull('department')->selectRaw('department, MAX(updated_at) as at')->groupBy('department')->get() as $r) {
                $bump($r->department, $r->at);
            }
        }

        return $latest;
    }

    private function areaLabel(string $type, ?string $key): string
    {
        static $offices;
        $offices ??= OfficeMember::offices();

        return match ($type) {
            'department' => Department::where('slug', $key)->value('name') ?? strtoupper((string) $key),
            'office' => $offices[$key]['name'] ?? (string) $key,
            'section' => (SitePage::SECTIONS[$key]['label'] ?? ucfirst((string) $key)).' pages',
            'notices' => 'Notices & news',
            'iqac' => 'IQAC',
            default => 'Other',
        };
    }

    /** "Updated Member: Dr. X, Created Slide and 3 more". */
    private function describe(array $items, int $count): string
    {
        $parts = array_map(fn ($i) => ucfirst($i['action'] ?? 'updated').' '.strtolower($i['model'] ?? 'item').(! empty($i['label']) ? ': '.$i['label'] : ''), array_slice($items, 0, 2));
        $more = $count - count($parts);

        return implode(', ', $parts).($more > 0 ? " and {$more} more" : '');
    }
}
