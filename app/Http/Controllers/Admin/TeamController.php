<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AdminAccess;
use App\Support\Phone;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TeamController extends Controller
{
    public function index(): Response
    {
        $members = User::query()
            ->where('role', 'admin')
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'phone', 'admin_role', 'is_active', 'last_login_label'])
            ->map(fn (User $user): array => [
                ...$user->only(['id', 'name', 'email', 'phone', 'is_active', 'last_login_label']),
                'admin_role' => AdminAccess::roleKey($user),
            ]);

        return Inertia::render('Admin/Team/Index', [
            'members' => $members,
            'roles' => collect(AdminAccess::ROLES)->map(fn (array $role): array => [
                'name' => $role['name'],
                'permissions' => $role['permissions'],
            ]),
            'modules' => AdminAccess::MODULES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->normalizePhone($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')],
            'phone' => ['required', 'string', 'max:30', Rule::unique('users', 'phone')],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'admin_role' => ['required', 'string', Rule::in(array_keys(AdminAccess::ROLES))],
        ]);

        User::create([
            ...$validated,
            'role' => 'admin',
            'is_active' => true,
            'can_message' => false,
            'phone_verified_at' => now(),
            'subscription_plan' => 'free',
            'billing_cycle' => 'm',
        ]);

        return back()->with('success', "অ্যাডমিন \"{$validated['name']}\" যোগ হয়েছে।");
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $member = User::where('role', 'admin')->findOrFail($id);
        $this->normalizePhone($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($member->id)],
            'phone' => ['required', 'string', 'max:30', Rule::unique('users', 'phone')->ignore($member->id)],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
            'admin_role' => ['required', 'string', Rule::in(array_keys(AdminAccess::ROLES))],
            'is_active' => ['boolean'],
        ]);

        $isActive = $request->boolean('is_active', true);
        $wasSuper = $member->is_active && AdminAccess::roleKey($member) === 'super';
        $staysSuper = $isActive && $validated['admin_role'] === 'super';

        if ($member->id === $request->user()->id && (! $isActive || $validated['admin_role'] !== AdminAccess::roleKey($member))) {
            return back()->with('error', 'নিজের ভূমিকা বদলানো বা নিজের অ্যাকাউন্ট বন্ধ করা যাবে না।');
        }

        if ($wasSuper && ! $staysSuper && ! $this->otherActiveSuperExists($member)) {
            return back()->with('error', 'কমপক্ষে একজন চালু সুপার অ্যাডমিন থাকতে হবে।');
        }

        $payload = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'admin_role' => $validated['admin_role'],
            'is_active' => $isActive,
        ];

        if (! empty($validated['password'])) {
            $payload['password'] = $validated['password'];
        }

        $member->update($payload);

        return back()->with('success', "\"{$member->name}\"-এর তথ্য আপডেট হয়েছে।");
    }

    private function otherActiveSuperExists(User $except): bool
    {
        return User::where('role', 'admin')
            ->where('is_active', true)
            ->whereKeyNot($except->id)
            ->get(['id', 'admin_role'])
            ->contains(fn (User $user): bool => AdminAccess::roleKey($user) === 'super');
    }

    private function normalizePhone(Request $request): void
    {
        if ($request->filled('phone')) {
            $request->merge(['phone' => Phone::normalize((string) $request->input('phone'))]);
        }
    }
}
