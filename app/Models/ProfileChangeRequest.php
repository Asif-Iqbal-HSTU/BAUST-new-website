<?php

namespace App\Models;

use App\Http\Controllers\Admin\DepartmentMemberController;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;

/**
 * A change a person made to their own profile, waiting for the profile's
 * focal point (department) or office admin to approve it.
 */
class ProfileChangeRequest extends Model
{
    public const DEPARTMENT = 'department';

    public const OFFICE = 'office';

    /** Field labels shown to reviewers, in display order. */
    public const LABELS = [
        'name' => 'Name', 'photo' => 'Photo', 'phone' => 'Phone', 'email' => 'Email', 'personal_email' => 'Other emails',
        'google_scholar_url' => 'Google Scholar', 'researchgate_url' => 'ResearchGate',
        'education' => 'Education', 'specialization' => 'Specialization', 'areas_of_interest' => 'Areas of interest',
        'biography' => 'Biography', 'experience' => 'Experience', 'research' => 'Research', 'publications' => 'Publications',
        'achievements' => 'Achievements', 'seminars' => 'Seminars', 'training' => 'Training', 'others' => 'Others',
    ];

    // Not "changes"/"original": Eloquent models already use those names internally.
    protected $fillable = ['user_id', 'profile_type', 'profile_id', 'scope', 'proposed', 'previous', 'status', 'reviewed_by', 'reviewed_at', 'review_note'];

    protected $casts = ['proposed' => 'array', 'previous' => 'array', 'reviewed_at' => 'datetime'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function profile(): DepartmentMember|OfficeMember|null
    {
        return $this->profile_type === self::DEPARTMENT
            ? DepartmentMember::find($this->profile_id)
            : OfficeMember::find($this->profile_id);
    }

    /** e.g. "Lecturer, Department of Computer Science and Engineering" */
    public function profileLabel(): string
    {
        $p = $this->profile();
        $where = $this->profile_type === self::DEPARTMENT
            ? (Department::where('slug', $this->scope)->value('name') ?? strtoupper($this->scope))
            : (OfficeMember::offices()[$this->scope]['name'] ?? $this->scope);

        return trim(($p?->designation ? "{$p->designation}, " : '').$where);
    }

    /** Email the reviewers that this request is waiting (queued). */
    public function notifyReviewers(): void
    {
        foreach (self::reviewerEmails($this->profile_type, $this->scope) as $email) {
            \Illuminate\Support\Facades\Mail::to($email)->queue(new \App\Mail\ProfileChangeSubmitted($this, $this->profileLabel()));
        }
    }

    /** Tell the person what happened to their request (queued). */
    public function notifySubmitter(): void
    {
        if ($this->user?->email) {
            \Illuminate\Support\Facades\Mail::to($this->user->email)->queue(new \App\Mail\ProfileChangeReviewed($this, $this->profileLabel()));
        }
    }

    public function scopePending(Builder $q): Builder
    {
        return $q->where('status', 'pending');
    }

    public static function pendingFor(string $type, int $profileId): ?self
    {
        return self::pending()->where('profile_type', $type)->where('profile_id', $profileId)->latest('id')->first();
    }

    /** Requests this user may review: their departments' and offices' profiles. */
    public function scopeReviewableBy(Builder $q, User $user): Builder
    {
        if ($user->isSuperAdmin()) {
            return $q;
        }
        $departments = $user->manageableDepartmentSlugs();
        $offices = self::reviewableOffices($user);

        return $q->where(fn ($w) => $w
            ->where(fn ($d) => $d->where('profile_type', self::DEPARTMENT)->whereIn('scope', $departments ?: ['-']))
            ->orWhere(fn ($o) => $o->where('profile_type', self::OFFICE)->whereIn('scope', $offices ?: ['-'])));
    }

    /** @return list<string> */
    public static function reviewableOffices(User $user): array
    {
        if ($user->isMember()) {
            return [];
        }

        return array_values(array_filter(array_keys(OfficeMember::offices()), fn ($slug) => $user->canManageOffice($slug)));
    }

    public function canBeReviewedBy(User $user): bool
    {
        return $user->isSuperAdmin() || ($this->profile_type === self::DEPARTMENT
            ? $user->canManageDepartment($this->scope)
            : ! $user->isMember() && $user->canManageOffice($this->scope));
    }

    /**
     * Who is emailed about a request: the department's focal points, or the
     * office's admins; the website mailbox when nobody is assigned.
     *
     * @return list<string>
     */
    public static function reviewerEmails(string $type, string $scope): array
    {
        $users = User::whereNotIn('role', [User::MEMBER_ROLE, 'super_admin'])->get()
            ->filter(fn (User $u) => $type === self::DEPARTMENT
                ? $u->isDeptAdmin() && $u->canManageDepartment($scope)
                : $u->canManageOffice($scope));

        $emails = $users->pluck('email')->filter()->unique()->values()->all();

        return $emails ?: [config('mail.recipients.admin_activity')];
    }

    /**
     * The fields of $data that differ from the profile's current values.
     *
     * @return array{0: array<string, mixed>, 1: array<string, mixed>} [changes, original]
     */
    public static function diff(Model $profile, array $data): array
    {
        $changes = [];
        $original = [];
        foreach (array_keys(self::LABELS) as $field) {
            if (! array_key_exists($field, $data)) {
                continue;
            }
            $old = $profile->getAttribute($field);
            if (self::normalize($old) !== self::normalize($data[$field])) {
                $changes[$field] = $data[$field];
                $original[$field] = $old;
            }
        }

        return [$changes, $original];
    }

    /** Comparable form: empty list, null and "" are all "empty". */
    private static function normalize(mixed $v): string
    {
        if (is_array($v)) {
            $v = array_values(array_filter(array_map(fn ($x) => is_string($x) ? trim($x) : $x, $v), fn ($x) => $x !== '' && $x !== null));

            return $v === [] ? '' : json_encode($v);
        }

        return trim((string) $v);
    }

    /**
     * Record (or update) the person's pending change for a profile. Returns
     * null when nothing differs from what is live (any pending request is
     * withdrawn then).
     */
    public static function submit(User $user, string $type, DepartmentMember|OfficeMember $profile, array $data): ?self
    {
        [$changes, $original] = self::diff($profile, $data);
        $pending = self::pendingFor($type, $profile->id);

        if ($changes === []) {
            $pending?->discard();

            return null;
        }

        if ($pending) {
            // A photo uploaded with the earlier request but no longer wanted.
            $oldPhoto = $pending->proposed['photo'] ?? null;
            if ($oldPhoto !== ($changes['photo'] ?? null)) {
                self::deleteUnusedPhoto($oldPhoto, $profile);
            }
            $pending->update(['user_id' => $user->id, 'proposed' => $changes, 'previous' => $original]);

            return $pending;
        }

        return self::create([
            'user_id' => $user->id,
            'profile_type' => $type,
            'profile_id' => $profile->id,
            'scope' => $type === self::DEPARTMENT ? $profile->department : $profile->office,
            'proposed' => $changes,
            'previous' => $original,
        ]);
    }

    /** Put the changes live. */
    public function approve(User $reviewer): void
    {
        $profile = $this->profile();
        if ($profile instanceof DepartmentMember) {
            DepartmentMemberController::saveMember($profile, $this->proposed);
        } elseif ($profile) {
            $profile->update($this->proposed);
        }
        $this->update(['status' => 'approved', 'reviewed_by' => $reviewer->id, 'reviewed_at' => now()]);
    }

    public function reject(User $reviewer, ?string $note): void
    {
        self::deleteUnusedPhoto($this->proposed['photo'] ?? null, $this->profile());
        $this->update(['status' => 'rejected', 'reviewed_by' => $reviewer->id, 'reviewed_at' => now(), 'review_note' => $note]);
    }

    /** The person undid their changes before review. */
    public function discard(): void
    {
        self::deleteUnusedPhoto($this->proposed['photo'] ?? null, $this->profile());
        $this->delete();
    }

    private static function deleteUnusedPhoto(?string $photo, ?Model $profile): void
    {
        if ($photo && str_starts_with($photo, '/storage/') && $profile?->getAttribute('photo') !== $photo) {
            Storage::disk('public')->delete(str_replace('/storage/', '', $photo));
        }
    }
}
