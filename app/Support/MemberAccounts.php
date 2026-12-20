<?php

namespace App\Support;

use App\Models\DepartmentMember;
use App\Models\OfficeMember;
use App\Models\User;
use App\Models\UserLoginEmail;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Works out who the people on the website are, from the faculty/staff and
 * office staff records and their email addresses, and gives each person one
 * login that edits only their own profile(s).
 *
 * Records are the same person when they share an email address AND the names
 * match once titles are removed. Shared office mailboxes (one address listed
 * for several different people, e.g. a registrar office address) never become
 * logins, so nobody can sign in to somebody else's profile.
 */
class MemberAccounts
{
    /** Words dropped when comparing names: ranks, titles, honours, Md./Mst. */
    private const NAME_NOISE = [
        'prof', 'professor', 'dr', 'engr', 'eng', 'lt', 'col', 'gen', 'brig', 'maj', 'capt', 'cdr', 'sgt', 'retd', 'retired',
        'phd', 'psc', 'ndc', 'afwc', 'pbgm', 'sigs', 'mr', 'mrs', 'ms', 'md', 'mst', 'mohammad', 'mohammed', 'muhammad',
        'associate', 'assistant', 'adjunct',
    ];

    /**
     * Office addresses listed on several people's profiles that belong to one
     * of them: address => that person's name. Only that person logs in with it;
     * for everyone else it is just the office contact shown on their profile.
     */
    public const OWNED_MAILBOXES = [
        'registrar@baust.edu.bd' => 'Col Chowdhury Saif Uddin Kawsar', // the Registrar
    ];

    public static function normalizeName(string $name): string
    {
        $name = Str::lower(Str::ascii($name));
        $name = preg_replace('/\(.*?\)/', ' ', $name);
        $words = preg_split('/[^a-z]+/', $name, -1, PREG_SPLIT_NO_EMPTY);

        return implode(' ', array_diff($words, self::NAME_NOISE));
    }

    /** @return list<string> valid, lower-cased addresses found in a field (may hold several). */
    public static function emailsIn(?string $value): array
    {
        $parts = preg_split('/[\s,;\/]+/', (string) $value, -1, PREG_SPLIT_NO_EMPTY);

        return array_values(array_unique(array_filter(
            array_map(fn ($e) => UserLoginEmail::normalize(trim($e, '<>()[].')), $parts),
            fn ($e) => filter_var($e, FILTER_VALIDATE_EMAIL) !== false,
        )));
    }

    /**
     * Current (non ex-) faculty and staff, and visible office staff, as
     * people. Each person: name, emails (their logins, official address
     * first), department / office record ids, and any shared mailboxes left out.
     *
     * @return array{people: list<array{name: string, emails: list<string>, department_ids: list<int>, office_ids: list<int>, shared: list<string>}>, sharedOnly: list<array{name: string, emails: list<string>}>, sharedEmails: list<string>}
     */
    public function people(): array
    {
        $records = [];
        foreach (DepartmentMember::where('status', '!=', 'ex_faculty')->orderBy('id')->get(['id', 'name', 'email', 'personal_email']) as $m) {
            $records[] = ['key' => "d{$m->id}", 'type' => 'department', 'id' => $m->id, 'name' => $m->name,
                'emails' => array_values(array_unique([...self::emailsIn($m->email), ...self::emailsIn($m->personal_email)]))];
        }
        foreach (OfficeMember::where('is_hidden', false)->orderBy('id')->get(['id', 'name', 'email']) as $m) {
            $records[] = ['key' => "o{$m->id}", 'type' => 'office', 'id' => $m->id, 'name' => $m->name, 'emails' => self::emailsIn($m->email)];
        }
        // An owned office mailbox stays only with its owner.
        foreach ($records as &$r) {
            $r['emails'] = array_values(array_filter($r['emails'], fn ($e) => ! isset(self::OWNED_MAILBOXES[$e])
                || self::normalizeName(self::OWNED_MAILBOXES[$e]) === self::normalizeName($r['name'])));
        }
        unset($r);
        $records = array_values(array_filter($records, fn ($r) => $r['emails'] !== []));

        // An address listed for records with different names is a shared mailbox.
        $namesByEmail = [];
        foreach ($records as $r) {
            foreach ($r['emails'] as $e) {
                $namesByEmail[$e][self::normalizeName($r['name'])] = true;
            }
        }
        $shared = array_keys(array_filter($namesByEmail, fn ($names) => count($names) > 1));

        // Union records that share a personal (non-shared) address.
        $parent = [];
        $find = function (string $x) use (&$parent, &$find): string {
            $parent[$x] ??= $x;

            return $parent[$x] === $x ? $x : ($parent[$x] = $find($parent[$x]));
        };
        $owner = [];
        foreach ($records as $r) {
            $find($r['key']);
            foreach (array_diff($r['emails'], $shared) as $e) {
                if (isset($owner[$e])) {
                    $parent[$find($r['key'])] = $find($owner[$e]);
                } else {
                    $owner[$e] = $r['key'];
                }
            }
        }

        $groups = [];
        foreach ($records as $r) {
            $groups[$find($r['key'])][] = $r;
        }

        $people = [];
        $sharedOnly = [];
        foreach ($groups as $recs) {
            $all = array_values(array_unique(array_merge(...array_column($recs, 'emails'))));
            $logins = array_values(array_diff($all, $shared));
            // Official (baust.edu.bd) addresses first: the first one is the account's main email.
            usort($logins, fn ($a, $b) => [! str_ends_with($a, '@baust.edu.bd'), $a] <=> [! str_ends_with($b, '@baust.edu.bd'), $b]);
            $name = $recs[0]['name'];
            if ($logins === []) {
                $sharedOnly[] = ['name' => $name, 'emails' => $all];

                continue;
            }
            $people[] = [
                'name' => $name,
                'emails' => $logins,
                'department_ids' => array_values(array_column(array_filter($recs, fn ($r) => $r['type'] === 'department'), 'id')),
                'office_ids' => array_values(array_column(array_filter($recs, fn ($r) => $r['type'] === 'office'), 'id')),
                'shared' => array_values(array_intersect($all, $shared)),
            ];
        }
        usort($people, fn ($a, $b) => strcasecmp($a['name'], $b['name']));

        return ['people' => $people, 'sharedOnly' => $sharedOnly, 'sharedEmails' => $shared];
    }

    /**
     * The existing accounts a person's addresses already log in to.
     *
     * @param  list<string>  $emails
     * @return Collection<int, User>
     */
    public function existingUsers(array $emails): Collection
    {
        return collect($emails)->map(fn ($e) => User::findByLoginEmail($e))->filter()->unique('id')->values();
    }

    /** A random alphanumeric password without look-alike characters (0/O, 1/l/I). */
    public static function generatePassword(int $length = 12): string
    {
        $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
        do {
            $password = '';
            for ($i = 0; $i < $length; $i++) {
                $password .= $chars[random_int(0, strlen($chars) - 1)];
            }
        } while (! preg_match('/[A-Z]/', $password) || ! preg_match('/[a-z]/', $password) || ! preg_match('/\d/', $password));

        return $password;
    }

    /**
     * Create or update the person's member account with a new password, give
     * it all their addresses and link their profiles to it.
     *
     * @param  array{name: string, emails: list<string>, department_ids: list<int>, office_ids: list<int>}  $person
     */
    public function provision(array $person, string $password, ?User $user = null): User
    {
        return DB::transaction(function () use ($person, $password, $user) {
            $user ??= new User(['role' => User::MEMBER_ROLE, 'email' => $person['emails'][0]]);
            $user->name = $person['name'];
            $user->password = $password;
            $user->email_verified_at ??= now();
            $user->save();

            foreach ($person['emails'] as $email) {
                UserLoginEmail::firstOrCreate(['email' => $email], ['user_id' => $user->id]);
            }
            DepartmentMember::whereIn('id', $person['department_ids'])->update(['user_id' => $user->id]);
            OfficeMember::whereIn('id', $person['office_ids'])->update(['user_id' => $user->id]);

            return $user;
        });
    }

    /** Link profiles to an existing (admin) account without touching its password. */
    public function linkProfiles(array $person, User $user): void
    {
        DepartmentMember::whereIn('id', $person['department_ids'])->update(['user_id' => $user->id]);
        OfficeMember::whereIn('id', $person['office_ids'])->update(['user_id' => $user->id]);
    }
}
