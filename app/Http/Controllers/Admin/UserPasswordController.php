<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserLoginEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

/**
 * User Passwords (super admin only): find an account by any of its login
 * emails and set a new password, e.g. for someone who is locked out.
 */
class UserPasswordController extends Controller
{
    public function index(Request $request): Response
    {
        $email = trim((string) $request->query('email', ''));
        $user = $email !== '' ? User::findByLoginEmail($email) : null;

        // No exact match: offer accounts whose email contains what was typed.
        $matches = [];
        if ($email !== '' && ! $user) {
            $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], UserLoginEmail::normalize($email)).'%';
            $ids = User::whereRaw('LOWER(email) LIKE ?', [$like])->limit(20)->pluck('id')
                ->merge(UserLoginEmail::where('email', 'like', $like)->limit(20)->pluck('user_id'))
                ->unique()->take(20);
            $matches = User::whereIn('id', $ids)->orderBy('email')->get()->map(fn (User $u) => $this->summary($u))->values();
        }

        return Inertia::render('Admin/UserPasswords/Index', [
            'email' => $email,
            'account' => $user ? $this->summary($user) : null,
            'matches' => $matches,
        ]);
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'password' => ['required', 'string', Password::defaults(), 'confirmed'],
        ]);

        $user->forceFill([
            'password' => Hash::make($validated['password']),
            'remember_token' => Str::random(60),
        ])->save();

        // Sign the account out everywhere else, so only the new password works from now on.
        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->where('id', '!=', $request->session()->getId())
                ->delete();
        }

        return redirect()
            ->route('admin.user-passwords.index', ['email' => $user->email])
            ->with('success', "Password changed for {$user->email}. They can now log in with the new password.");
    }

    private function summary(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'department' => $user->department,
            'otherEmails' => $user->loginEmails()->pluck('email')
                ->reject(fn ($e) => strtolower($e) === strtolower((string) $user->email))->values(),
            'createdAt' => $user->created_at?->toDateString(),
        ];
    }
}
