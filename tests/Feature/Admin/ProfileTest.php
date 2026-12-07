<?php

namespace Tests\Feature\Admin;

use Database\Factories\UserFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_admin_role_can_open_and_update_their_own_profile(): void
    {
        $admin = UserFactory::new()->admin()->create(['admin_role' => 'modr', 'email' => 'mod@example.com']);
        $this->withoutVite()->actingAs($admin);

        $this->get(route('admin.profile.edit'))
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Profile/Edit')->where('profile.email', 'mod@example.com'));

        $this->put(route('admin.profile.update'), [
            'name' => 'New Name',
            'email' => 'mod@example.com',
            'phone' => '+880 1911-000111',
            'designation' => 'Moderator',
        ])->assertSessionHasNoErrors();

        $this->assertSame('New Name', $admin->fresh()?->name);
        $this->assertSame('01911000111', $admin->fresh()?->phone);
        $this->assertSame('modr', $admin->fresh()?->admin_role);
    }

    public function test_changing_the_login_email_needs_the_current_password(): void
    {
        $admin = UserFactory::new()->admin()->create();
        $payload = ['name' => $admin->name, 'phone' => $admin->phone, 'email' => 'new@example.com'];
        $this->actingAs($admin);

        $this->put(route('admin.profile.update'), $payload)->assertSessionHasErrors('current_password');
        $this->put(route('admin.profile.update'), [...$payload, 'current_password' => 'wrong'])->assertSessionHasErrors('current_password');
        $this->put(route('admin.profile.update'), [...$payload, 'current_password' => 'password'])->assertSessionHasNoErrors();

        $this->assertSame('new@example.com', $admin->fresh()?->email);
    }

    public function test_the_password_can_be_changed_only_with_the_current_one(): void
    {
        $admin = UserFactory::new()->admin()->create();
        $this->actingAs($admin);

        $this->put(route('admin.profile.password'), ['current_password' => 'wrong', 'password' => 'newsecret123', 'password_confirmation' => 'newsecret123'])
            ->assertSessionHasErrors('current_password');
        $this->put(route('admin.profile.password'), ['current_password' => 'password', 'password' => 'newsecret123', 'password_confirmation' => 'different'])
            ->assertSessionHasErrors('password');
        $this->put(route('admin.profile.password'), ['current_password' => 'password', 'password' => 'newsecret123', 'password_confirmation' => 'newsecret123'])
            ->assertSessionHasNoErrors();

        $this->assertTrue(Hash::check('newsecret123', (string) $admin->fresh()?->password));
        $this->assertAuthenticatedAs($admin);
    }

    public function test_login_is_blocked_after_five_wrong_passwords(): void
    {
        $admin = UserFactory::new()->admin()->create(['email' => 'locked@example.com']);

        foreach (range(1, 5) as $attempt) {
            $this->post(route('admin.login.store'), ['email' => 'locked@example.com', 'password' => 'wrong']);
        }

        $this->post(route('admin.login.store'), ['email' => 'locked@example.com', 'password' => 'password'])
            ->assertSessionHasErrors('email');
        $this->assertGuest();

        $this->travel(61)->seconds();
        $this->post(route('admin.login.store'), ['email' => 'locked@example.com', 'password' => 'password']);
        $this->assertAuthenticatedAs($admin);
    }
}
