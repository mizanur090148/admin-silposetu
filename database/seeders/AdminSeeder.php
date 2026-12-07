<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminSeeder extends Seeder
{
    /**
     * Create the first admin. An existing account is left untouched, and production never gets
     * the well-known development password.
     */
    public function run(): void
    {
        $password = app()->isProduction() ? Str::password(16) : '12345678';

        $admin = User::firstOrCreate(
            ['email' => 'admin@gentlestyle.com'],
            [
                'name' => 'System Administrator',
                'phone' => '01700000000',
                'password' => Hash::make($password),
                'role' => 'admin',
                'designation' => 'Super Admin',
                'organization_name' => 'ShilpoSetu HQ',
                'is_owner' => true,
                'is_vendor_rep' => false,
                'can_message' => true,
                'is_active' => true,
                'phone_verified_at' => now(),
                'subscription_plan' => 'pro',
                'billing_cycle' => 'y',
            ]
        );

        if ($admin->wasRecentlyCreated) {
            $this->command?->warn("Admin created: {$admin->email} / {$password} (change it after the first login)");
        }
    }
}
