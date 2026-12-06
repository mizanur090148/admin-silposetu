<?php

namespace Tests\Feature\Admin;

use App\Models\Announcement;
use App\Models\Factory;
use App\Models\MasterItem;
use App\Models\SubscriptionPayment;
use App\Models\SupportTicket;
use App\Models\SystemSetting;
use Database\Factories\UserFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ControlPanelModulesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite()->actingAs(UserFactory::new()->admin()->create());
    }

    public function test_a_confirmed_payment_ends_the_factory_trial(): void
    {
        $factory = Factory::factory()->create(['trial_ends_at' => now()->addDays(3)]);

        $this->post(route('admin.subscriptions.payments.store'), [
            'factory_id' => $factory->id,
            'amount_tk' => 1500,
            'for_label' => 'নভেম্বর ২০২৬',
            'method' => 'bkash',
            'trx_id' => 'BK123',
            'paid_on' => now()->toDateString(),
            'status' => 'verify',
        ])->assertSessionHasNoErrors();

        $payment = SubscriptionPayment::firstOrFail();
        $this->assertStringStartsWith('INV-'.now()->format('ym').'-', $payment->invoice_no);
        $this->assertNotNull($factory->fresh()?->trial_ends_at);

        $this->post(route('admin.subscriptions.payments.verify', $payment->id), ['status' => 'ok'])->assertSessionHasNoErrors();

        $this->assertSame('ok', $payment->fresh()?->status);
        $this->assertNull($factory->fresh()?->trial_ends_at);
        $this->get(route('admin.subscriptions.index'))
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Payments/Index')->where('summary.received_this_month_tk', 1500));
    }

    public function test_support_tickets_can_be_opened_answered_and_closed(): void
    {
        $this->post(route('admin.support.store'), [
            'from_name' => 'মদিনা নিটিং',
            'contact_name' => 'মজিদ',
            'subject' => 'বিকাশে টাকা দিয়েছি',
            'priority' => 'high',
            'message' => 'এখনো বাকি দেখাচ্ছে',
        ])->assertSessionHasNoErrors();

        $ticket = SupportTicket::firstOrFail();
        $this->assertSame('T-1001', $ticket->ticket_no);

        $this->post(route('admin.support.reply', $ticket->id), ['message' => 'মিলেছে'])->assertSessionHasNoErrors();
        $this->assertSame('pending', $ticket->fresh()?->status);
        $this->assertCount(2, $ticket->fresh()?->messages_json ?? []);

        $this->post(route('admin.support.close', $ticket->id));
        $this->assertSame('closed', $ticket->fresh()?->status);
        $this->get(route('admin.support.show', $ticket->id))->assertOk();
    }

    public function test_announcements_record_their_audience_size(): void
    {
        Factory::factory()->count(3)->create();

        $this->post(route('admin.announcements.store'), ['audience' => 'all', 'channels' => ['app', 'sms'], 'message' => 'সার্ভার আপডেট'])
            ->assertSessionHasNoErrors();
        $this->post(route('admin.announcements.store'), ['audience' => 'all', 'channels' => [], 'message' => 'x'])
            ->assertSessionHasErrors('channels');

        $this->assertSame(3, Announcement::firstOrFail()->reach_count);
    }

    public function test_master_data_starts_with_the_default_lists_and_can_be_edited(): void
    {
        $this->get(route('admin.master-data.index'))->assertOk();
        $this->assertTrue(MasterItem::where('list', 'faults')->where('value', 'Hole')->exists());

        $this->post(route('admin.master-data.store'), ['list' => 'areas', 'value' => 'মিরপুর'])->assertSessionHasNoErrors();
        $this->post(route('admin.master-data.store'), ['list' => 'areas', 'value' => 'মিরপুর'])->assertSessionHasErrors('value');

        $item = MasterItem::where('value', 'মিরপুর')->firstOrFail();
        $this->delete(route('admin.master-data.destroy', $item->id));
        $this->assertModelMissing($item);
    }

    public function test_system_flags_and_maintenance_message_are_saved(): void
    {
        $this->put(route('admin.system.update'), [
            'maintenance' => true,
            'maintenance_message' => 'রাত ২টায় আপডেট',
            'flags' => ['video' => false, 'voice' => true],
        ])->assertSessionHasNoErrors();

        $this->assertTrue(SystemSetting::read('maintenance')['on']);
        $this->assertFalse(SystemSetting::read('flags')['video']);
        $this->assertFalse(SystemSetting::read('flags')['jobs']);

        $this->get(route('admin.system.index'))
            ->assertInertia(fn (Assert $page) => $page->where('settings.maintenance', true)->where('settings.flags.voice', true));
    }
}
