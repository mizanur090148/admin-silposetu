<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SystemController extends Controller
{
    public const FLAGS = [
        'video' => 'অডিও ও ভিডিও কল',
        'voice' => 'ভয়েস মেসেজ',
        'freem' => 'খালি মেশিন খোঁজা',
        'jobs' => 'চাকরির পাতা',
        'services' => 'নিটখাতা সার্ভিস',
        'partner' => 'পার্টনার প্রোগ্রামে নতুন যোগদান',
    ];

    public function index(): Response
    {
        return Inertia::render('Admin/System/Index', [
            'settings' => $this->settings(),
            'flagLabels' => self::FLAGS,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'maintenance' => ['boolean'],
            'maintenance_message' => ['nullable', 'string', 'max:255'],
            'flags' => ['array'],
            'flags.*' => ['boolean'],
        ]);

        SystemSetting::write('maintenance', [
            'on' => $request->boolean('maintenance'),
            'message' => trim((string) ($validated['maintenance_message'] ?? '')),
        ]);

        SystemSetting::write('flags', collect(self::FLAGS)
            ->map(fn (string $label, string $key): bool => (bool) ($validated['flags'][$key] ?? false))
            ->all());

        return back()->with('success', 'সিস্টেম সেটিং সেভ হয়েছে।');
    }

    /**
     * @return array{maintenance: bool, maintenance_message: string, flags: array<string, bool>}
     */
    private function settings(): array
    {
        $maintenance = SystemSetting::read('maintenance', ['on' => false, 'message' => '']);
        $flags = SystemSetting::read('flags', []);

        return [
            'maintenance' => (bool) ($maintenance['on'] ?? false),
            'maintenance_message' => (string) ($maintenance['message'] ?? ''),
            'flags' => collect(self::FLAGS)->map(fn (string $label, string $key): bool => (bool) ($flags[$key] ?? true))->all(),
        ];
    }
}
