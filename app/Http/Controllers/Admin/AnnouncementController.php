<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Factory;
use App\Models\Partner;
use App\Models\Supplier;
use App\Models\Vendor;
use App\Support\PlanCatalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    private const AUDIENCES = [
        'all' => 'সব ফ্যাক্টরি',
        'trial' => 'ট্রায়ালে থাকা ফ্যাক্টরি',
        'due' => 'ট্রায়াল শেষ, প্যাকেজ বাছেনি এমন',
        'ven' => 'সব ভেন্ডর',
        'sup' => 'সব সাপ্লায়ার',
        'par' => 'সব পার্টনার',
    ];

    public function index(): Response
    {
        return Inertia::render('Admin/Announcements/Index', [
            'announcements' => Announcement::with('sender:id,name')->latest('id')->limit(50)->get(),
            'audiences' => collect(self::AUDIENCES)->map(fn (string $label, string $key): array => [
                'label' => $label,
                'count' => $this->audienceSize($key),
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'audience' => ['required', 'string', Rule::in(array_keys(self::AUDIENCES))],
            'channels' => ['required', 'array', 'min:1'],
            'channels.*' => ['string', Rule::in(['app', 'wa', 'mail', 'sms'])],
            'message' => ['required', 'string', 'max:1000'],
        ]);

        Announcement::create([
            'audience' => $validated['audience'],
            'channels_json' => array_values(array_unique($validated['channels'])),
            'message' => trim($validated['message']),
            'reach_count' => $this->audienceSize($validated['audience']),
            'sent_by' => $request->user()->id,
        ]);

        return back()->with('success', 'ঘোষণা সংরক্ষণ হয়েছে।');
    }

    private function audienceSize(string $audience): int
    {
        return match ($audience) {
            'ven' => Vendor::count(),
            'sup' => Supplier::count(),
            'par' => Partner::count(),
            default => Factory::query()
                ->withCount('factoryMachines')
                ->get()
                ->filter(function (Factory $f) use ($audience): bool {
                    $state = PlanCatalog::factoryHealth($f, (int) $f->factory_machines_count)['trial_state'];

                    return match ($audience) {
                        'trial' => in_array($state, ['trialing', 'expiring'], true),
                        'due' => $state === 'expired',
                        default => true,
                    };
                })
                ->count(),
        };
    }
}
