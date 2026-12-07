<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\AdminAccess;
use App\Support\Phone;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The signed-in admin's own account. Open to every admin role.
 */
class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Admin/Profile/Edit', [
            'profile' => $user->only(['name', 'email', 'phone', 'designation', 'last_login_label']),
            'roleName' => AdminAccess::ROLES[AdminAccess::roleKey($user)]['name'],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($request->filled('phone')) {
            $request->merge(['phone' => Phone::normalize((string) $request->input('phone'))]);
        }

        // The email is the login name, so changing it needs the password.
        $emailChanges = $request->input('email') !== $user->email;

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['required', 'string', 'max:30', Rule::unique('users', 'phone')->ignore($user->id)],
            'designation' => ['nullable', 'string', 'max:255'],
            'current_password' => $emailChanges ? ['required', 'current_password'] : ['nullable'],
        ]);

        $user->update([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'designation' => $validated['designation'] ?? null,
        ]);

        return back()->with('success', 'প্রোফাইল আপডেট হয়েছে।');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'string', Password::min(8), 'confirmed', 'different:current_password'],
        ]);

        $user = $request->user();
        $user->update(['password' => $validated['password']]);

        Auth::logoutOtherDevices($validated['password']);
        $user->revokeAppSessions();
        $request->session()->regenerate();

        return back()->with('success', 'পাসওয়ার্ড বদলেছে। অন্য ডিভাইস থেকে লগআউট করে দেওয়া হয়েছে।');
    }
}
