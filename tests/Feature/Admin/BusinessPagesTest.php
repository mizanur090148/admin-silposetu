<?php

namespace Tests\Feature\Admin;

use App\Models\Advertisement;
use App\Models\Factory;
use App\Models\SystemSetting;
use Database\Factories\UserFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BusinessPagesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite()->actingAs(UserFactory::new()->admin()->create());
    }

    public function test_pending_advertisements_can_be_approved_from_the_approvals_page(): void
    {
        $ad = Advertisement::create(['org_name' => 'Metro', 'placement' => 'banner', 'title' => 'Yarn', 'cta_label' => 'Call', 'duration_label' => '30', 'status' => 'pending']);

        $this->get(route('admin.approvals.index'))
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Approvals/Index')->where('pending', 1)->has('items', 1));

        $this->post(route('admin.approvals.decide', ['ad', $ad->id]), ['decision' => 'ok'])->assertSessionHasNoErrors();

        $this->assertSame('active', $ad->fresh()?->status);
        $this->get(route('admin.approvals.index'))->assertInertia(fn (Assert $page) => $page->has('items', 0));
    }

    public function test_plan_features_and_limits_are_saved(): void
    {
        $this->get(route('admin.plans.index'))
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Plans/Index')->where('matrix.s.hajira', false)->where('matrix.g.hajira', true));

        $this->put(route('admin.plans.update'), [
            'matrix' => ['s' => ['hajira' => true]],
            'limits' => ['s' => ['users' => 8, 'gb' => 6]],
        ])->assertSessionHasNoErrors();

        $this->assertTrue(SystemSetting::read('plan_features')['s']['hajira']);
        $this->assertSame(8, SystemSetting::read('plan_limits')['s']['users']);
    }

    public function test_gift_progress_is_tracked_for_eligible_factories(): void
    {
        $factory = Factory::factory()->create(['plan_code' => 'p', 'billing_cycle' => 'y', 'trial_ends_at' => null]);

        $this->put(route('admin.gifts.update', $factory->id), ['domain' => 'apexknit.com', 'step' => 2])->assertSessionHasNoErrors();
        $this->put(route('admin.gifts.update', $factory->id), ['domain' => 'not a domain', 'step' => 2])->assertSessionHasErrors('domain');

        $this->get(route('admin.gifts.index'))
            ->assertInertia(fn (Assert $page) => $page->where('summary.eligible', 1)->where('factories.0.domain', 'apexknit.com')->where('factories.0.step', 2));
    }

    public function test_reports_summarise_plans_and_areas(): void
    {
        Factory::factory()->create(['plan_code' => 'g', 'billing_cycle' => 'm', 'trial_ends_at' => null, 'area' => 'সাভার']);

        $this->get(route('admin.reports.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Reports/Index')
                ->where('summary.conversion_pct', 100)
                ->where('byPlan.1.monthly_tk', 1500)
                ->where('byArea.0.area', 'সাভার'));
    }

    public function test_dashboard_income_counts_only_paying_factories(): void
    {
        Factory::factory()->create(['plan_code' => 'g', 'billing_cycle' => 'm', 'trial_ends_at' => null]);
        Factory::factory()->create(['plan_code' => 'p', 'billing_cycle' => 'm', 'trial_ends_at' => now()->addDays(10)]);
        Factory::factory()->create(['plan_code' => 'e', 'billing_cycle' => 'm', 'trial_ends_at' => now()->subDay()]);

        $this->get(route('admin.dashboard'))
            ->assertInertia(fn (Assert $page) => $page->where('stats.estimated_mrr_tk', 1500));
    }
}
