<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Admin\DepartmentMemberController;
use App\Models\Department;
use App\Models\DepartmentMember;
use App\Models\OfficeMember;
use App\Models\ProfileChangeRequest;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * "My Profile": every person on the website edits only their own profile(s)
 * (faculty/staff and office staff records linked to their login). Fields that
 * describe their position — designation, department, rank, status, order —
 * stay with the admins.
 */
class MyProfileController extends Controller
{
    /** Department profile fields a person cannot change about themselves. */
    private const LOCKED_DEPARTMENT_FIELDS = ['designation', 'category', 'department', 'type', 'employment_type', 'status', 'is_head', 'order'];

    public function index(Request $request)
    {
        $user = $request->user();
        $departmentProfiles = $user->departmentProfiles()->orderBy('id')->get();
        $officeProfiles = $user->officeProfiles()->orderBy('id')->get();

        // One faculty/staff profile and nothing else: go straight to its editor.
        if ($departmentProfiles->count() === 1 && $officeProfiles->isEmpty() && ! $request->boolean('list')) {
            return redirect()->route('my-profile.members.edit', $departmentProfiles->first());
        }

        $deptNames = Department::pluck('name', 'slug');
        $officeNames = collect(OfficeMember::offices())->map(fn ($o) => $o['name']);

        return Inertia::render('MyProfile/Index', [
            'departmentProfiles' => $departmentProfiles->map(fn (DepartmentMember $m) => [
                'id' => $m->id, 'name' => $m->name, 'designation' => $m->designation, 'photo' => $m->photo,
                'where' => $deptNames[$m->department] ?? strtoupper((string) $m->department),
                'publicUrl' => "/{$m->department}/faculty",
                'pendingSince' => ProfileChangeRequest::pendingFor(ProfileChangeRequest::DEPARTMENT, $m->id)?->updated_at,
            ]),
            'officeProfiles' => $officeProfiles->map(function (OfficeMember $m) use ($officeNames) {
                // Show the person their own pending version, so they can keep editing it.
                $pending = ProfileChangeRequest::pendingFor(ProfileChangeRequest::OFFICE, $m->id);
                $m->fill($pending?->proposed ?? []);

                return [
                    'id' => $m->id, 'name' => $m->name, 'designation' => $m->designation, 'photo' => $m->photo,
                    'phone' => $m->phone, 'email' => $m->email, 'education' => $m->education ?? [],
                    'where' => $officeNames[$m->office] ?? $m->office,
                    'pendingSince' => $pending?->updated_at,
                ];
            }),
            'loginEmails' => $user->loginEmails()->orderBy('id')->pluck('email')->push($user->email)->unique()->values(),
        ]);
    }

    public function editMember(Request $request, DepartmentMember $member)
    {
        $this->authorizeOwn($request, $member->user_id);

        // Start from the person's pending (not yet approved) version, if any.
        $pending = ProfileChangeRequest::pendingFor(ProfileChangeRequest::DEPARTMENT, $member->id);
        $member->fill($pending?->proposed ?? []);

        return Inertia::render('Admin/Members/Form', [
            'member' => $member,
            'pendingSince' => $pending?->updated_at,
            'needsReview' => ! $request->user()->canManageDepartment($member->department),
            'departments' => [],
            'selfService' => true,
            'hasOtherProfiles' => $request->user()->departmentProfiles()->count() + $request->user()->officeProfiles()->count() > 1,
        ]);
    }

    public function updateMember(Request $request, DepartmentMember $member)
    {
        $this->authorizeOwn($request, $member->user_id);

        // Position fields always keep their current values, whatever is sent.
        $request->merge(collect(self::LOCKED_DEPARTMENT_FIELDS)
            ->mapWithKeys(fn ($f) => [$f => $member->getAttribute($f)])->all());

        $data = app(DepartmentMemberController::class)->prepareUpdate($request, $member);

        // Focal points / admins who could edit this profile anyway: straight to the website.
        if ($request->user()->canManageDepartment($member->department)) {
            DepartmentMemberController::saveMember($member, $data);

            return back()->with('success', 'Your profile has been updated on the website.');
        }

        return $this->submitForReview($request, ProfileChangeRequest::DEPARTMENT, $member, $data);
    }

    /** Queue the change for the focal point and tell them; nothing goes live yet. */
    private function submitForReview(Request $request, string $type, DepartmentMember|OfficeMember $profile, array $data)
    {
        $change = ProfileChangeRequest::submit($request->user(), $type, $profile, $data);
        if (! $change) {
            return back()->with('success', 'No changes to send — your profile already shows this.');
        }
        $change->notifyReviewers();

        return back()->with('success', 'Thank you! Your changes were sent for review and will appear on the website once approved.');
    }

    public function updateOffice(Request $request, OfficeMember $officeMember)
    {
        $this->authorizeOwn($request, $officeMember->user_id);

        $v = $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'nullable|string|max:255',
            'email' => 'nullable|string|max:500',
            'education' => 'nullable|string',
            'photo_file' => 'nullable|image|max:2048',
        ]);

        $data = [
            'name' => $v['name'],
            'phone' => $v['phone'] ?? null,
            'email' => $v['email'] ?? null,
            'education' => array_values(array_filter(array_map('trim', preg_split('/\r?\n/', $v['education'] ?? '')))),
        ];
        if ($request->hasFile('photo_file')) {
            $data['photo'] = '/storage/'.$request->file('photo_file')->store('offices', 'public');
        }

        if (! $request->user()->isMember() && $request->user()->canManageOffice($officeMember->office)) {
            $officeMember->update($data);

            return back()->with('success', 'Your office profile has been updated on the website.');
        }

        return $this->submitForReview($request, ProfileChangeRequest::OFFICE, $officeMember, $data);
    }

    /** Only the person linked to a profile may edit it here. */
    private function authorizeOwn(Request $request, ?int $ownerId): void
    {
        abort_unless($ownerId !== null && $ownerId === $request->user()->id, 403, 'You can only edit your own profile.');
    }
}
