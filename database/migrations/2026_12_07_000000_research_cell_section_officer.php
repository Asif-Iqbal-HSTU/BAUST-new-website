<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Research & Publication Cell team: Md. Ajgor Ali and Md. Sharier Hasan leave
 * the cell; Deputy Librarian Md. Saiful Alom Milon joins as Section Officer
 * (Additional Duty). The stored page content is updated in place so any other
 * edits made through the admin panel are kept.
 */
return new class extends Migration
{
    private const KEY = 'research.research-publication';

    private const REMOVED = [
        ['name' => 'Md. Ajgor Ali', 'role' => 'Member', 'designation' => 'Laboratory Technician, Department of Mechanical Engineering', 'phone' => '01713419110', 'photo' => '/images/research/team/research-md-ajgor-ali.jpg'],
        ['name' => 'Md. Sharier Hasan', 'role' => 'Member', 'designation' => 'Computer Operator', 'phone' => '01722400520', 'photo' => '/images/research/team/research-md-sharier-hasan.jpg'],
    ];

    private const ADDED = ['name' => 'Md. Saiful Alom Milon', 'role' => 'Section Officer (Additional Duty)', 'designation' => 'Deputy Librarian, Office of the Librarian', 'phone' => '01769662699', 'photo' => '/images/offices/librarian/2.jpg'];

    public function up(): void
    {
        $this->apply(function (array $team) {
            $gone = array_column(self::REMOVED, 'name');
            $team = array_values(array_filter($team, fn ($m) => ! in_array($m['name'] ?? null, $gone, true)));
            if (! in_array(self::ADDED['name'], array_column($team, 'name'), true)) {
                $team[] = self::ADDED;
            }

            return $team;
        });
    }

    public function down(): void
    {
        $this->apply(function (array $team) {
            $team = array_values(array_filter($team, fn ($m) => ($m['name'] ?? null) !== self::ADDED['name']));
            $names = array_column($team, 'name');
            foreach (self::REMOVED as $m) {
                if (! in_array($m['name'], $names, true)) {
                    $team[] = $m;
                }
            }

            return $team;
        });
    }

    private function apply(callable $change): void
    {
        $page = DB::table('site_pages')->where('key', self::KEY)->first();
        if (! $page) {
            return;
        }

        $content = json_decode($page->content, true) ?: [];
        if (! isset($content['cell']['team_members']) || ! is_array($content['cell']['team_members'])) {
            return;
        }
        $content['cell']['team_members'] = $change($content['cell']['team_members']);

        DB::table('site_pages')->where('id', $page->id)->update([
            'content' => json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            'updated_at' => now(),
        ]);
    }
};
