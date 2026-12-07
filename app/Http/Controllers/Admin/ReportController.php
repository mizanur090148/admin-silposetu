<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Factory;
use App\Models\SubscriptionPayment;
use App\Support\PlanCatalog;
use App\Support\PlanFeatures;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function index(): Response
    {
        $factories = Factory::query()->withCount('factoryMachines')->get();

        $states = $factories->countBy(fn (Factory $f): string => PlanCatalog::factoryHealth($f, (int) $f->factory_machines_count)['trial_state']);
        $paying = $factories->whereNull('trial_ends_at')->filter(fn (Factory $f): bool => PlanCatalog::monthlyRevenueFor($f) > 0);
        $paid = (int) ($states['active_paid'] ?? 0);
        $decided = $paid + (int) ($states['expired'] ?? 0);

        return Inertia::render('Admin/Reports/Index', [
            'summary' => [
                'conversion_pct' => $decided > 0 ? (int) round($paid / $decided * 100) : null,
                'average_revenue_tk' => $paying->count() > 0 ? round($paying->avg(fn (Factory $f): float => PlanCatalog::monthlyRevenueFor($f))) : 0,
                'total_machines' => (int) $factories->sum('factory_machines_count'),
                'total_factories' => $factories->count(),
            ],
            'byPlan' => collect(PlanFeatures::PLAN_CODES)->map(function (string $code) use ($factories, $paying): array {
                return [
                    'name' => PlanCatalog::get($code)['bn_name'],
                    'factories' => $factories->where('plan_code', $code)->count(),
                    'monthly_tk' => $paying->where('plan_code', $code)->sum(fn (Factory $f): float => PlanCatalog::monthlyRevenueFor($f)),
                ];
            })->values(),
            'byArea' => $factories
                ->groupBy(fn (Factory $f): string => $f->area ?: 'এলাকা নেই')
                ->map(fn ($group, string $area): array => [
                    'area' => $area,
                    'factories' => $group->count(),
                    'machines' => (int) $group->sum('factory_machines_count'),
                ])
                ->sortByDesc('factories')
                ->values(),
            'monthlyPayments' => collect(range(5, 0))->map(function (int $ago): array {
                $month = now()->startOfMonth()->subMonths($ago);

                return [
                    'label' => $month->format('m/y'),
                    'value' => (float) SubscriptionPayment::where('status', 'ok')
                        ->whereBetween('paid_on', [$month, $month->copy()->endOfMonth()])
                        ->sum('amount_tk'),
                ];
            })->values(),
        ]);
    }
}
