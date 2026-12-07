<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Factory;
use App\Models\SystemSetting;
use App\Support\PlanCatalog;
use App\Support\PlanFeatures;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PlanController extends Controller
{
    public function index(): Response
    {
        $counts = Factory::query()->selectRaw('plan_code, COUNT(*) as total')->groupBy('plan_code')->pluck('total', 'plan_code');

        return Inertia::render('Admin/Plans/Index', [
            'plans' => collect(PlanFeatures::PLAN_CODES)->map(fn (string $code): array => [
                ...PlanCatalog::get($code),
                'factories' => (int) ($counts[$code] ?? 0),
            ])->values(),
            'groups' => PlanFeatures::GROUPS,
            'matrix' => PlanFeatures::matrix(),
            'limits' => PlanFeatures::limits(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'matrix' => ['required', 'array'],
            'matrix.*.*' => ['boolean'],
            'limits' => ['required', 'array'],
            'limits.*.users' => ['nullable', 'integer', 'min:0', 'max:100000'],
            'limits.*.gb' => ['nullable', 'integer', 'min:0', 'max:100000'],
        ]);

        $matrix = [];
        $limits = [];
        foreach (PlanFeatures::PLAN_CODES as $code) {
            foreach (PlanFeatures::keys() as $feature) {
                $matrix[$code][$feature] = (bool) ($validated['matrix'][$code][$feature] ?? false);
            }
            $limits[$code] = [
                'users' => (int) ($validated['limits'][$code]['users'] ?? 0),
                'gb' => (int) ($validated['limits'][$code]['gb'] ?? 0),
            ];
        }

        SystemSetting::write('plan_features', $matrix);
        SystemSetting::write('plan_limits', $limits);

        return back()->with('success', 'প্যাকেজের ফিচার আর সীমা সেভ হয়েছে।');
    }
}
