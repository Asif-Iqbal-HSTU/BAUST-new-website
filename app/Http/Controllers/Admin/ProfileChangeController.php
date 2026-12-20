<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProfileChangeRequest;
use Illuminate\Http\Request;
use Inertia\Inertia;

/**
 * Profile Updates: focal points and office admins review the changes people
 * made to their own profiles; approved changes go live on the website.
 */
class ProfileChangeController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        abort_if($user->isMember(), 403);

        $present = fn (ProfileChangeRequest $c) => [
            'id' => $c->id,
            'status' => $c->status,
            'person' => $c->user?->name,
            'personEmail' => $c->user?->email,
            'profileLabel' => $c->profileLabel(),
            'profileType' => $c->profile_type,
            'submittedAt' => $c->updated_at,
            'reviewedAt' => $c->reviewed_at,
            'reviewer' => $c->reviewer?->name,
            'note' => $c->review_note,
            'fields' => collect(ProfileChangeRequest::LABELS)
                ->filter(fn ($label, $field) => array_key_exists($field, $c->proposed))
                ->map(fn ($label, $field) => [
                    'field' => $field, 'label' => $label,
                    'old' => $c->previous[$field] ?? null, 'new' => $c->proposed[$field],
                ])->values(),
        ];

        $scoped = ProfileChangeRequest::reviewableBy($user)->with(['user', 'reviewer']);

        return Inertia::render('Admin/ProfileChanges/Index', [
            'pending' => (clone $scoped)->pending()->oldest('updated_at')->get()->map($present),
            'recent' => (clone $scoped)->where('status', '!=', 'pending')->latest('reviewed_at')->limit(30)->get()->map($present),
        ]);
    }

    public function approve(Request $request, ProfileChangeRequest $change)
    {
        $this->authorizeReview($request, $change);
        $change->approve($request->user());
        $change->notifySubmitter();

        return back()->with('success', "Approved — {$change->user?->name}'s changes are now live.");
    }

    public function reject(Request $request, ProfileChangeRequest $change)
    {
        $this->authorizeReview($request, $change);
        $note = $request->validate(['note' => 'nullable|string|max:2000'])['note'] ?? null;
        $change->reject($request->user(), $note);
        $change->notifySubmitter();

        return back()->with('success', "Rejected — {$change->user?->name} has been told.");
    }

    private function authorizeReview(Request $request, ProfileChangeRequest $change): void
    {
        abort_unless($change->canBeReviewedBy($request->user()), 403, 'This profile is not in your department or office.');
        abort_unless($change->status === 'pending', 409, 'This update has already been reviewed.');
    }
}
