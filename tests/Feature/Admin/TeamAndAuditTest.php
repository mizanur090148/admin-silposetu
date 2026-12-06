<?php

namespace Tests\Feature\Admin;

use App\Models\AuditLog;
use App\Models\Factory;
use App\Models\User;
use Database\Factories\UserFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TeamAndAuditTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_admin_without_a_role_keeps_full_access(): void
    {
        $admin = UserFactory::new()->admin()->create(['admin_role' => null]);

        $this->withoutVite()->actingAs($admin)->get(route('admin.team.index'))->assertOk();
        $this->get(route('admin.security.index'))->assertOk();
    }

    public function test_roles_limit_what_an_admin_can_view_and_change(): void
    {
        $support = UserFactory::new()->admin()->create(['admin_role' => 'sup']);
        $moderator = UserFactory::new()->admin()->create(['admin_role' => 'modr']);
        $factory = Factory::factory()->create();

        $this->withoutVite()->actingAs($support);
        $this->get(route('admin.factories.index'))->assertOk();
        $this->delete(route('admin.factories.destroy', $factory->id))
            ->assertRedirect(route('admin.dashboard'))
            ->assertSessionHas('error');
        $this->assertModelExists($factory);
        $this->get(route('admin.team.index'))->assertRedirect(route('admin.dashboard'));

        $this->actingAs($moderator)->get(route('admin.factories.index'))->assertRedirect(route('admin.dashboard'));
    }

    public function test_admin_changes_are_written_to_the_audit_log(): void
    {
        $admin = UserFactory::new()->admin()->create();
        $factory = Factory::factory()->create();

        $this->actingAs($admin)->post(route('admin.factories.toggleQr', $factory->id));
        $this->get(route('admin.factories.index'));

        $log = AuditLog::where('type', 'action')->firstOrFail();
        $this->assertSame('admin.factories.toggleQr', $log->action);
        $this->assertSame("id={$factory->id}", $log->target);
        $this->assertSame($admin->id, $log->user_id);
        $this->assertSame(1, AuditLog::count());
    }

    public function test_logins_and_failed_logins_are_recorded(): void
    {
        $admin = UserFactory::new()->admin()->create(['email' => 'owner@example.com']);

        $this->post(route('admin.login.store'), ['email' => 'owner@example.com', 'password' => 'wrong']);
        $this->post(route('admin.login.store'), ['email' => 'owner@example.com', 'password' => 'password']);

        $this->assertSame(1, AuditLog::where('type', 'login_failed')->where('target', 'owner@example.com')->count());
        $this->assertSame($admin->id, AuditLog::where('type', 'login')->firstOrFail()->user_id);
    }

    public function test_team_members_can_be_added_and_the_last_super_admin_is_protected(): void
    {
        $super = UserFactory::new()->admin()->create(['admin_role' => 'super']);
        $this->withoutVite()->actingAs($super);

        $this->post(route('admin.team.store'), [
            'name' => 'Rakib',
            'email' => 'rakib@example.com',
            'phone' => '+880 1811-223344',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'admin_role' => 'acc',
        ])->assertSessionHasNoErrors();

        $member = User::where('email', 'rakib@example.com')->firstOrFail();
        $this->assertSame('admin', $member->role);
        $this->assertSame('acc', $member->admin_role);
        $this->assertSame('01811223344', $member->phone);

        $this->put(route('admin.team.update', $super->id), [
            'name' => $super->name,
            'email' => $super->email,
            'phone' => $super->phone,
            'admin_role' => 'ops',
            'is_active' => true,
        ])->assertSessionHas('error');
        $this->assertSame('super', $super->fresh()?->admin_role);

        $this->put(route('admin.team.update', $member->id), [
            'name' => 'Rakib',
            'email' => 'rakib@example.com',
            'phone' => '01811223344',
            'admin_role' => 'sup',
            'is_active' => false,
        ])->assertSessionHasNoErrors();
        $this->assertFalse($member->fresh()?->is_active);
        $this->assertSame('sup', $member->fresh()?->admin_role);
    }
}
