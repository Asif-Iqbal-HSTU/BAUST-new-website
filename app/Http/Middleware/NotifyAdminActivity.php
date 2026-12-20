<?php

namespace App\Http\Middleware;

use App\Mail\AdminActivityNotification;
use App\Support\AdminActivity;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\HttpFoundation\Response;

class NotifyAdminActivity
{
    /**
     * Account/session housekeeping that isn't a website content update, and
     * update requests, which send their own UpdateRequestNotification.
     */
    private const SKIP_ROUTES = ['logout', 'login', 'login.store', 'two-factor.*', 'password.confirm*', 'verification.*', 'appearance*', 'admin.update-requests.*'];

    public function __construct(private AdminActivity $activity)
    {
    }

    /**
     * Emails a summary of what an admin changed in this request. Bulk
     * reorders run as query-builder updates (no model events), so successful
     * reorder routes are reported even without recorded changes.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        try {
            return $this->report($request, $response);
        } finally {
            $this->activity->flush();
        }
    }

    private function report(Request $request, Response $response): Response
    {
        $user = $request->user();
        $route = $request->route()?->getName();

        if (! $user || $request->isMethodSafe() || $response->getStatusCode() >= 400 || ($route && $request->routeIs(...self::SKIP_ROUTES))) {
            return $response;
        }

        // A failed validation redirects back with freshly flashed errors.
        if ($request->hasSession() && in_array('errors', $request->session()->get('_flash.new', []), true)) {
            return $response;
        }

        $changes = $this->activity->changes();
        $isReorder = $route !== null && str_ends_with($route, 'reorder');

        if ($changes === [] && ! $isReorder) {
            return $response;
        }

        try {
            Mail::to(config('mail.recipients.admin_activity'))->queue(new AdminActivityNotification(
                adminName: $user->name,
                adminEmail: $user->email,
                adminRole: $user->role,
                method: $request->method(),
                url: $request->fullUrl(),
                route: $route,
                ip: $request->ip(),
                occurredAt: now()->timezone('Asia/Dhaka')->format('d M Y, h:i A'),
                changes: $changes,
            ));
        } catch (\Throwable $e) {
            // Never fail an admin's save because the notification couldn't be queued.
            report($e);
        }

        $this->log($request, $changes, $route);

        return $response;
    }

    /**
     * Keeps a record of the update for the Department Updates dashboard: one row per
     * area (department, office, section, ...) the request touched. Written with the
     * query builder so the log itself isn't picked up as a model change.
     */
    private function log(Request $request, array $changes, ?string $route): void
    {
        try {
            $user = $request->user();
            $changes = array_values(array_filter($changes, fn ($c) => $c['loggable'] ?? true));
            if ($changes === [] && ! ($route && str_ends_with($route, 'reorder'))) {
                return;
            }

            // Where the request itself points (admin/departments/{slug}/..., admin/offices/{office}/...),
            // or the admin's own department, for changes that don't say.
            $fallback = match (true) {
                is_string($request->route('slug')) && str_starts_with((string) $route, 'admin.departments.') => ['type' => 'department', 'key' => $request->route('slug')],
                is_string($request->route('office')) => ['type' => 'office', 'key' => $request->route('office')],
                $user->isDeptAdmin() => ['type' => 'department', 'key' => $user->department],
                default => ['type' => 'other', 'key' => null],
            };

            $groups = [];
            foreach ($changes ?: [['action' => 'reordered', 'model' => 'Order', 'label' => null, 'area' => null]] as $c) {
                $area = ($c['area']['key'] ?? null) !== null || in_array($c['area']['type'] ?? null, ['notices', 'iqac'], true) ? $c['area'] : $fallback;
                $k = $area['type'].':'.$area['key'];
                $groups[$k] ??= ['area' => $area, 'items' => []];
                $groups[$k]['items'][] = ['action' => $c['action'], 'model' => $c['model'], 'label' => $c['label']];
            }

            foreach ($groups as $g) {
                DB::table('admin_activities')->insert([
                    'user_id' => $user->id,
                    'user_name' => $user->name,
                    'user_role' => $user->role,
                    'area_type' => $g['area']['type'],
                    'area_key' => $g['area']['key'],
                    'changes_count' => count($g['items']),
                    'summary' => json_encode(array_slice($g['items'], 0, 10), JSON_UNESCAPED_UNICODE),
                    'route' => $route,
                    'created_at' => now(),
                ]);
            }
        } catch (\Throwable $e) {
            // Never fail an admin's save because the log couldn't be written.
            report($e);
        }
    }
}
