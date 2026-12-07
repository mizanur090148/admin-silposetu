<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Factory;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GiftController extends Controller
{
    private const STEPS = ['অনুরোধ এসেছে', 'ডোমেইন কেনা', 'ওয়েবসাইট তৈরি', 'ইমেইল চালু', 'হস্তান্তর'];

    public function index(): Response
    {
        $progress = SystemSetting::read('gifts', []);
        $eligibleIds = $this->eligible()->pluck('id');

        $factories = Factory::query()
            ->whereIn('id', $eligibleIds->merge(array_keys($progress))->unique())
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'plan_code', 'billing_cycle'])
            ->map(fn (Factory $f): array => [
                'id' => $f->id,
                'code' => $f->code,
                'name' => $f->name,
                'plan_code' => $f->plan_code,
                'billing_cycle' => $f->billing_cycle,
                'domain' => $progress[$f->id]['domain'] ?? '',
                'step' => (int) ($progress[$f->id]['step'] ?? 0),
            ]);

        return Inertia::render('Admin/Gifts/Index', [
            'factories' => $factories,
            'steps' => self::STEPS,
            'summary' => [
                'eligible' => $eligibleIds->count(),
                'live' => $factories->where('step', '>=', 4)->count(),
            ],
        ]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $factory = Factory::findOrFail($id);
        $validated = $request->validate([
            'domain' => ['nullable', 'string', 'max:120', 'regex:/^[a-z0-9.-]+\.[a-z]{2,}$/i'],
            'step' => ['required', 'integer', 'min:0', 'max:'.count(self::STEPS)],
        ]);

        $progress = SystemSetting::read('gifts', []);
        $progress[$factory->id] = ['domain' => $validated['domain'] ?? '', 'step' => (int) $validated['step']];
        SystemSetting::write('gifts', $progress);

        return back()->with('success', "\"{$factory->name}\"-এর উপহারের অগ্রগতি সেভ হয়েছে।");
    }

    /**
     * Paying Pro and Enterprise factories on annual billing.
     */
    private function eligible()
    {
        return Factory::query()
            ->whereIn('plan_code', ['p', 'e'])
            ->where('billing_cycle', 'y')
            ->whereNull('trial_ends_at');
    }
}
