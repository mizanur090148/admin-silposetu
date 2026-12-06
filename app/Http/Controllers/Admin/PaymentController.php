<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Factory;
use App\Models\SubscriptionPayment;
use App\Support\DocumentNumber;
use App\Support\PlanCatalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    public function index(): Response
    {
        $payments = SubscriptionPayment::with('factory:id,code,name')->latest('id')->limit(200)->get();

        $overdue = Factory::query()
            ->withCount('factoryMachines')
            ->get()
            ->filter(fn (Factory $f): bool => PlanCatalog::factoryHealth($f, (int) $f->factory_machines_count)['trial_state'] === 'expired')
            ->map(fn (Factory $f): array => [
                'id' => $f->id,
                'code' => $f->code,
                'name' => $f->name,
                'phone' => $f->owner?->phone ?? $f->phone,
                'plan_code' => $f->plan_code,
                'days_over' => (int) abs(PlanCatalog::factoryHealth($f, 0)['days_left'] ?? 0),
                'amount_tk' => PlanCatalog::monthlyRevenueFor($f) ?: PlanCatalog::get($f->plan_code)['monthly_tk'],
            ])
            ->values();

        $toVerify = $payments->where('status', 'verify');

        return Inertia::render('Admin/Payments/Index', [
            'payments' => $payments,
            'overdue' => $overdue,
            'factories' => Factory::orderBy('name')->get(['id', 'code', 'name']),
            'summary' => [
                'received_this_month_tk' => (float) SubscriptionPayment::where('status', 'ok')
                    ->whereBetween('paid_on', [now()->startOfMonth(), now()->endOfMonth()])
                    ->sum('amount_tk'),
                'verify_count' => $toVerify->count(),
                'verify_tk' => (float) $toVerify->sum('amount_tk'),
                'overdue_count' => $overdue->count(),
                'annual_customers' => Factory::where('billing_cycle', 'y')->whereNull('trial_ends_at')->count(),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'factory_id' => ['required', 'integer', 'exists:factories,id'],
            'amount_tk' => ['required', 'numeric', 'min:1'],
            'for_label' => ['required', 'string', 'max:80'],
            'method' => ['required', 'string', Rule::in(['bkash', 'nagad', 'bank', 'cash'])],
            'trx_id' => ['nullable', 'string', 'max:60'],
            'paid_on' => ['required', 'date'],
            'status' => ['required', 'string', Rule::in(['verify', 'ok'])],
        ]);

        $payment = SubscriptionPayment::create([
            ...$validated,
            'invoice_no' => DocumentNumber::next(SubscriptionPayment::class, 'invoice_no', 'INV-'.now()->format('ym').'-', 4),
            'verified_by' => $validated['status'] === 'ok' ? $request->user()->id : null,
        ]);

        if ($payment->status === 'ok') {
            $this->activate($payment);
        }

        return back()->with('success', "পেমেন্ট {$payment->invoice_no} লেখা হয়েছে।");
    }

    public function verify(Request $request, int $id): RedirectResponse
    {
        $payment = SubscriptionPayment::findOrFail($id);
        $validated = $request->validate(['status' => ['required', Rule::in(['ok', 'failed'])]]);

        $payment->update(['status' => $validated['status'], 'verified_by' => $request->user()->id]);

        if ($payment->status === 'ok') {
            $this->activate($payment);
        }

        return back()->with('success', $payment->status === 'ok' ? "{$payment->invoice_no} মিলেছে।" : "{$payment->invoice_no} মেলেনি বলে লেখা হয়েছে।");
    }

    /**
     * A confirmed payment ends the factory's free trial.
     */
    private function activate(SubscriptionPayment $payment): void
    {
        $payment->factory?->update(['trial_ends_at' => null]);
    }
}
