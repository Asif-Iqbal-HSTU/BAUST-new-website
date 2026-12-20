<?php

namespace App\Console\Commands;

use App\Mail\MemberCredentials;
use App\Models\Department;
use App\Models\DepartmentMember;
use App\Models\OfficeMember;
use App\Models\User;
use App\Models\UserLoginEmail;
use App\Support\MemberAccounts;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

/**
 * Gives every person on the website (current faculty, staff and office staff
 * with an email address) a login that edits only their own profile, and
 * emails it to each of their addresses.
 *
 *   php artisan members:send-credentials                     report only (nothing changes)
 *   php artisan members:send-credentials --sample=me@x.com   send a sample email (fake password) to one address
 *   php artisan members:send-credentials --only=a@baust.edu.bd --send   one person
 *   php artisan members:send-credentials --send              everyone not emailed yet
 *
 * Re-running skips people whose addresses were all emailed already; --resend
 * gives them a new password and emails them again.
 */
class SendMemberCredentials extends Command
{
    protected $signature = 'members:send-credentials
        {--send : Actually create accounts and send emails (otherwise only a report is printed)}
        {--only=* : Only the person who has this email address (repeatable)}
        {--resend : Also people already emailed (they get a NEW password)}
        {--sample= : Send one sample email with a fake password to this address and stop}
        {--delay=2 : Seconds to wait between emails (mail server rate limits)}';

    protected $description = 'Create member logins for everyone on the website and email them their credentials';

    public function handle(MemberAccounts $accounts): int
    {
        if ($sample = $this->option('sample')) {
            Mail::to($sample)->send(new MemberCredentials(
                name: 'Dr. Sample Person',
                recipient: 'sample.person@baust.edu.bd',
                loginEmails: ['sample.person@baust.edu.bd', 'sample.person@gmail.com'],
                password: MemberAccounts::generatePassword(),
                profiles: ['Associate Professor, Department of Computer Science and Engineering', 'Section Officer, Admission Office'],
            ));
            $this->info("Sample email sent to {$sample}.");

            return self::SUCCESS;
        }

        $send = (bool) $this->option('send');
        $only = array_map([UserLoginEmail::class, 'normalize'], (array) $this->option('only'));
        $result = $accounts->people();
        $people = $result['people'];
        if ($only) {
            $people = array_values(array_filter($people, fn ($p) => array_intersect($only, $p['emails'])));
            if (! $people) {
                $this->error('Nobody on the website has '.implode(', ', $only).' as a personal (non-shared) address.');

                return self::FAILURE;
            }
        }

        $deptNames = Department::pluck('name', 'slug');
        $officeNames = collect(OfficeMember::offices())->map(fn ($o) => $o['name']);
        $report = [];
        $counts = ['sent' => 0, 'failed' => 0, 'skipped' => 0, 'linked_admin' => 0, 'conflict' => 0];
        $first = true;

        foreach ($people as $person) {
            $existing = $accounts->existingUsers($person['emails']);

            if ($existing->count() > 1) {
                $counts['conflict']++;
                $this->warn("CONFLICT  {$person['name']}: addresses belong to different accounts (".$existing->pluck('email')->implode(', ').')');
                $report[] = [$person['name'], implode(' ', $person['emails']), 'conflict - not changed'];

                continue;
            }

            $user = $existing->first();
            if ($user && ! $user->isMember()) {
                // An admin account (e.g. a department focal point) – link the
                // profiles but never reset an admin's password.
                $counts['linked_admin']++;
                if ($send) {
                    $accounts->linkProfiles($person, $user);
                }
                $this->line("ADMIN     {$person['name']}: profiles linked to existing {$user->role} account {$user->email}; no email sent");
                $report[] = [$person['name'], implode(' ', $person['emails']), "linked to {$user->role} account"];

                continue;
            }

            $unsent = $user
                ? array_values(array_diff($person['emails'], UserLoginEmail::where('user_id', $user->id)->whereNotNull('credentials_sent_at')->pluck('email')->all()))
                : $person['emails'];
            if ($unsent === [] && ! $this->option('resend')) {
                $counts['skipped']++;
                $report[] = [$person['name'], implode(' ', $person['emails']), 'already sent'];

                continue;
            }

            $profiles = [
                ...DepartmentMember::whereIn('id', $person['department_ids'])->get()
                    ->map(fn ($m) => trim("{$m->designation}, ".($deptNames[$m->department] ?? strtoupper((string) $m->department)), ', ')),
                ...OfficeMember::whereIn('id', $person['office_ids'])->get()
                    ->map(fn ($m) => trim("{$m->designation}, ".($officeNames[$m->office] ?? $m->office), ', ')),
            ];
            $profiles = array_values(array_unique($profiles));

            if (! $send) {
                $this->line(sprintf('%-9s %s <%s>%s', $user ? 'RESEND' : 'NEW', $person['name'], implode(', ', $person['emails']),
                    $person['shared'] ? '  (shared mailbox left out: '.implode(', ', $person['shared']).')' : ''));
                $report[] = [$person['name'], implode(' ', $person['emails']), 'would send'];

                continue;
            }

            // One new password for the person, emailed to every address they have.
            $password = MemberAccounts::generatePassword();
            $user = $accounts->provision($person, $password, $user);

            $ok = [];
            foreach ($person['emails'] as $email) {
                if (! $first) {
                    sleep((int) $this->option('delay'));
                }
                $first = false;
                try {
                    Mail::to($email)->send(new MemberCredentials($person['name'], $email, $person['emails'], $password, $profiles));
                    UserLoginEmail::where('email', $email)->update(['credentials_sent_at' => now()]);
                    $ok[] = $email;
                    $counts['sent']++;
                } catch (\Throwable $e) {
                    $counts['failed']++;
                    $this->error("FAILED    {$person['name']} <{$email}>: ".$e->getMessage());
                }
            }
            $this->info("SENT      {$person['name']} <".implode(', ', $ok).'>');
            $report[] = [$person['name'], implode(' ', $person['emails']), 'sent to '.implode(' ', $ok)];
        }

        $this->newLine();
        $this->info(sprintf('%d people. %s', count($people), $send
            ? "Emails sent: {$counts['sent']}, failed: {$counts['failed']}, already done: {$counts['skipped']}, admin accounts linked: {$counts['linked_admin']}, conflicts: {$counts['conflict']}."
            : 'Report only - nothing was changed or sent. Add --send to do it.'));

        if (! $only && $result['sharedOnly']) {
            $this->newLine();
            $this->warn(count($result['sharedOnly']).' people only have a shared office mailbox, so they get no login (add a personal email to their profile first):');
            foreach ($result['sharedOnly'] as $p) {
                $this->line("  - {$p['name']} <".implode(', ', $p['emails']).'>');
            }
        }

        // A record of what happened (no passwords) for the website admin.
        $path = storage_path('app/member-credentials-'.now()->format('Ymd-His').($send ? '' : '-dry-run').'.csv');
        $fh = fopen($path, 'w');
        fputcsv($fh, ['name', 'emails', 'result']);
        foreach ($report as $row) {
            fputcsv($fh, $row);
        }
        fclose($fh);
        $this->line("Report: {$path}");

        return $counts['failed'] ? self::FAILURE : self::SUCCESS;
    }
}
