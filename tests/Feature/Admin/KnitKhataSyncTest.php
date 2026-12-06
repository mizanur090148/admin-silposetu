<?php

namespace Tests\Feature\Admin;

use App\Models\Bill;
use App\Models\Employee;
use App\Models\Factory;
use App\Models\FactoryMachine;
use App\Models\Partner;
use App\Models\Party;
use App\Models\StoreIssueLog;
use App\Models\StoreItem;
use App\Models\SubcontractOrder;
use App\Models\User;
use Database\Factories\UserFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KnitKhataSyncTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite()->actingAs(UserFactory::new()->admin()->create());
    }

    public function test_employees_get_per_factory_ids_default_designation_and_basic_salary(): void
    {
        $factory = Factory::factory()->create();
        $payload = [
            'factory_id' => $factory->id,
            'employee_type' => 'master',
            'shift' => 'Day',
            'status' => 'on_leave',
            'basic_salary' => 28000,
        ];

        $this->post(route('admin.workforce.employees.store'), [...$payload, 'name' => 'First'])->assertSessionHasNoErrors();
        $this->post(route('admin.workforce.employees.store'), [...$payload, 'name' => 'Second'])->assertSessionHasNoErrors();

        $this->assertSame(['MST-401', 'MST-402'], Employee::orderBy('id')->pluck('id_no')->all());
        $first = Employee::orderBy('id')->firstOrFail();
        $this->assertSame('নিটিং মাস্টার', $first->designation);
        $this->assertSame(28000.0, (float) $first->basic_salary);
        $this->assertSame(0.0, (float) $first->daily_wage);

        $this->post(route('admin.workforce.employees.store'), [...$payload, 'name' => 'Copy', 'id_no' => 'mst-401'])
            ->assertSessionHasErrors('id_no');
        $this->post(route('admin.workforce.employees.store'), [...$payload, 'name' => 'Bad', 'employee_type' => 'technician'])
            ->assertSessionHasErrors('employee_type');
    }

    public function test_party_phone_is_normalized_and_links_a_vendor_login(): void
    {
        $factory = Factory::factory()->create();
        $vendor = UserFactory::new()->create(['role' => 'ven', 'phone' => '01712345678']);
        $payload = ['factory_id' => $factory->id, 'name' => 'Apex Buying', 'type' => 'ven'];

        $this->post(route('admin.workforce.parties.store'), [...$payload, 'phone' => '+৮৮ ০১৭১২-৩৪৫৬৭৮'])
            ->assertSessionHasNoErrors();

        $this->assertSame('01712345678', Party::firstOrFail()->phone);
        $this->get(route('admin.workforce.index', ['tab' => 'parties']))
            ->assertInertia(fn (Assert $page) => $page->where('parties.data.0.vendor_logins.0.id', $vendor->id));

        $this->post(route('admin.workforce.parties.store'), [...$payload, 'name' => 'APEX BUYING'])
            ->assertSessionHasErrors('name');
    }

    public function test_orders_always_point_at_a_party_of_their_factory(): void
    {
        $factory = Factory::factory()->create();
        $existing = Party::create(['factory_id' => $factory->id, 'code' => 'abc', 'name' => 'ABC Knit', 'type' => 'ven']);
        $payload = ['factory_id' => $factory->id, 'fabric_summary' => 'Rib', 'total_qty_kg' => 100, 'rate_tk' => 10, 'status' => 'run'];

        $this->post(route('admin.orders.store'), [...$payload, 'order_no' => 'SC-A', 'party_code' => 'abc knit'])
            ->assertSessionHasNoErrors();

        $order = SubcontractOrder::where('order_no', 'SC-A')->firstOrFail();
        $this->assertSame($existing->id, $order->party_id);
        $this->assertSame('abc', $order->party_code);

        $this->put(route('admin.orders.update', $order->id), [...$payload, 'party_code' => 'xyz'])->assertSessionHasNoErrors();

        $created = Party::where('factory_id', $factory->id)->where('code', 'xyz')->firstOrFail();
        $this->assertSame($created->id, $order->fresh()?->party_id);
    }

    public function test_store_items_are_scoped_to_a_factory(): void
    {
        [$first, $second] = Factory::factory()->count(2)->create();
        $payload = ['item_code' => 'n1', 'name' => 'Needle', 'category' => 'নিডল ও সিংকার', 'unit' => 'pc', 'stock_qty' => 10, 'min_qty' => 2, 'unit_price' => 5];

        $this->post(route('admin.store.items.store'), [...$payload, 'factory_id' => $first->id])->assertSessionHasNoErrors();
        $this->post(route('admin.store.items.store'), [...$payload, 'factory_id' => $second->id])->assertSessionHasNoErrors();
        $this->post(route('admin.store.items.store'), [...$payload, 'factory_id' => $first->id])->assertSessionHasErrors('item_code');
        $this->post(route('admin.store.items.store'), [...$payload, 'factory_id' => $first->id, 'item_code' => ''])->assertSessionHasNoErrors();
        $this->assertSame(['n1', 'n2'], StoreItem::where('factory_id', $first->id)->orderBy('id')->pluck('item_code')->all());

        $item = StoreItem::where('factory_id', $second->id)->firstOrFail();
        $this->post(route('admin.store.items.movement', $item->id), ['type' => 'out', 'qty' => 3])->assertSessionHasNoErrors();
        $this->assertSame($second->id, (int) StoreIssueLog::firstOrFail()->factory_id);

        $this->get(route('admin.bills.index', ['tab' => 'store', 'factory_code' => $first->code]))
            ->assertInertia(fn (Assert $page) => $page->has('storeItems', 2)->has('storeIssueLogs', 0));
        $this->get(route('admin.bills.index', ['tab' => 'store', 'factory_code' => $second->code]))
            ->assertInertia(fn (Assert $page) => $page->has('storeItems', 1)->where('storeIssueLogs.0.item_name', 'Needle'));
    }

    public function test_bill_numbers_continue_from_the_highest_and_foreign_orders_are_rejected(): void
    {
        [$first, $second] = Factory::factory()->count(2)->create();
        SubcontractOrder::create(['order_no' => 'SC-B', 'factory_id' => $first->id, 'party_code' => 'abc', 'fabric_summary' => 'Rib', 'total_qty_kg' => 10, 'rate_tk' => 5, 'status' => 'run']);
        $prefix = 'BL-'.now()->format('ym').'-';
        Bill::create(['bill_no' => $prefix.'041', 'factory_code' => $first->code, 'party_code' => 'abc', 'bill_date' => now(), 'jv_no' => 'JV-1200', 'lines_json' => [], 'payments_json' => []]);
        $payload = ['factory_code' => $first->code, 'party_code' => 'abc', 'bill_date' => now()->toDateString(), 'order_no' => 'SC-B', 'fabrication' => 'Rib', 'qty_kg' => 10, 'rate_tk' => 5];

        $this->post(route('admin.bills.store'), [...$payload, 'factory_code' => $second->code])->assertSessionHasErrors('order_no');
        $this->post(route('admin.bills.store'), $payload)->assertSessionHasNoErrors();

        $bill = Bill::latest('id')->firstOrFail();
        $this->assertSame($prefix.'042', $bill->bill_no);
        $this->assertSame('JV-1201', $bill->jv_no);
    }

    public function test_machines_get_codes_and_keep_the_factory_total_in_sync(): void
    {
        $factory = Factory::factory()->create(['total_machines' => 30]);

        $this->post(route('admin.factory-machines.bulk'), ['factory_id' => $factory->id, 'count' => 3, 'knit_type' => 'f', 'dia' => 60, 'broadcast_free' => true])
            ->assertSessionHasNoErrors();

        $this->assertSame(['F-01', 'F-02', 'F-03'], FactoryMachine::orderBy('code')->pluck('code')->all());
        $this->assertSame(3, $factory->fresh()?->total_machines);
        $machine = FactoryMachine::orderBy('code')->firstOrFail();
        $this->assertSame('60" ফ্ল্যাট · 14G', $machine->spec_label);
        $this->assertSame(80, (int) $machine->daily_capacity_kg);
        $this->assertNotNull($machine->free_from);

        $this->post(route('admin.factory-machines.store'), [
            'factory_id' => $factory->id,
            'knit_type' => 'c',
            'dia' => 30,
            'gauge' => 24,
            'status' => 'free',
            'daily_capacity_kg' => 190,
        ])->assertSessionHasNoErrors();

        $circular = FactoryMachine::where('code', 'M-01')->firstOrFail();
        $this->assertSame('idle', $circular->status);
        $this->assertTrue($circular->broadcast_free);

        $this->delete(route('admin.factory-machines.destroy', $circular->id));
        $this->assertSame(3, $factory->fresh()?->total_machines);
    }

    public function test_user_changes_keep_ownership_partner_records_and_app_sessions_consistent(): void
    {
        $factory = Factory::factory()->create();
        $payload = ['name' => 'Karim', 'password' => 'secret123', 'password_confirmation' => 'secret123', 'subscription_plan' => 'free', 'billing_cycle' => 'm', 'is_active' => true];

        $this->post(route('admin.users.store'), [...$payload, 'phone' => '+880 1911-223344', 'role' => 'fac', 'factory_id' => $factory->id, 'is_owner' => true])
            ->assertSessionHasNoErrors();
        $this->post(route('admin.users.store'), [...$payload, 'phone' => '01922334455', 'role' => 'par'])
            ->assertSessionHasNoErrors();

        $owner = User::where('phone', '01911223344')->firstOrFail();
        $this->assertSame($owner->id, (int) $factory->fresh()?->owner_id);

        $partnerUser = User::where('phone', '01922334455')->firstOrFail();
        $partner = Partner::where('user_id', $partnerUser->id)->firstOrFail();
        $this->assertStringStartsWith('PAR-', $partner->partner_code);
        $this->assertSame($partner->partner_code, $partnerUser->partner_code);

        DB::table('personal_access_tokens')->insert([
            'tokenable_type' => User::class,
            'tokenable_id' => $owner->id,
            'name' => 'app',
            'token' => str_repeat('a', 64),
        ]);
        $this->post(route('admin.users.toggleStatus', $owner->id));
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_renaming_a_factory_code_carries_its_documents_and_codes_are_not_reused(): void
    {
        $factory = Factory::factory()->create(['code' => 'f7']);
        Bill::create(['bill_no' => 'BL-1', 'factory_code' => 'f7', 'party_code' => 'abc', 'bill_date' => now(), 'jv_no' => 'JV-1', 'lines_json' => [], 'payments_json' => []]);
        Bill::create(['bill_no' => 'BL-2', 'factory_code' => 'f12', 'party_code' => 'abc', 'bill_date' => now(), 'jv_no' => 'JV-2', 'lines_json' => [], 'payments_json' => []]);

        $this->put(route('admin.factories.update', $factory->id), [
            'code' => 'f8',
            'name' => $factory->name,
            'total_machines' => 5,
            'plan_code' => 'g',
            'billing_cycle' => 'm',
        ])->assertSessionHasNoErrors();

        $this->assertSame('f8', Bill::where('bill_no', 'BL-1')->value('factory_code'));
        $this->get(route('admin.factories.create'))
            ->assertInertia(fn (Assert $page) => $page->where('suggestedCode', 'f13'));
    }

    public function test_admin_can_change_a_factory_plan_and_billing_cycle(): void
    {
        $factory = Factory::factory()->create(['plan_code' => 'g', 'billing_cycle' => 'm']);

        $this->post(route('admin.factories.plan', $factory->id), ['plan_code' => 'p', 'billing_cycle' => 'y'])
            ->assertSessionHasNoErrors();

        $this->assertSame('p', $factory->fresh()?->plan_code);
        $this->assertSame('y', $factory->fresh()?->billing_cycle);

        $this->post(route('admin.factories.plan', $factory->id), ['plan_code' => 'x', 'billing_cycle' => 'm'])
            ->assertSessionHasErrors('plan_code');
    }
}
