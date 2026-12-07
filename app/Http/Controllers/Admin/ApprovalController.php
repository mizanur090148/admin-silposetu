<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Advertisement;
use App\Models\Supplier;
use App\Models\Vendor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ApprovalController extends Controller
{
    public function index(Request $request): Response
    {
        $filter = in_array($request->input('filter'), ['new', 'done', 'all'], true) ? $request->input('filter') : 'new';

        $ads = Advertisement::latest('id')->limit(200)->get()->map(fn (Advertisement $ad): array => [
            'type' => 'ad',
            'id' => $ad->id,
            'kind' => 'বিজ্ঞাপন',
            'who' => $ad->org_name,
            'title' => $ad->title,
            'date' => $ad->created_at?->toDateString(),
            'state' => match ($ad->status) {
                'pending' => 'new',
                'rejected' => 'no',
                default => 'ok',
            },
        ]);

        $badges = collect([
            'supplier' => Supplier::where('is_verified', false)->latest('id')->limit(200)->get(),
            'vendor' => Vendor::where('is_verified', false)->latest('id')->limit(200)->get(),
        ])->flatMap(fn ($rows, string $type) => $rows->map(fn ($row): array => [
            'type' => $type,
            'id' => $row->id,
            'kind' => 'ভেরিফায়েড ব্যাজ',
            'who' => $row->name,
            'title' => $type === 'supplier' ? 'সাপ্লায়ার যাচাই বাকি' : 'ভেন্ডর যাচাই বাকি',
            'date' => $row->created_at?->toDateString(),
            'state' => 'new',
        ])->all());

        $items = $ads->concat($badges);

        return Inertia::render('Admin/Approvals/Index', [
            'items' => $items
                ->filter(fn (array $item): bool => $filter === 'all' || ($filter === 'new') === ($item['state'] === 'new'))
                ->values(),
            'pending' => $items->where('state', 'new')->count(),
            'filter' => $filter,
        ]);
    }

    public function decide(Request $request, string $type, int $id): RedirectResponse
    {
        $validated = $request->validate(['decision' => ['required', Rule::in(['ok', 'no'])]]);
        $approved = $validated['decision'] === 'ok';

        if ($type === 'ad') {
            Advertisement::findOrFail($id)->update(['status' => $approved ? 'active' : 'rejected']);
        } elseif ($approved) {
            $model = $type === 'supplier' ? Supplier::class : Vendor::class;
            $model::findOrFail($id)->update(['is_verified' => true]);
        }

        return back()->with('success', $approved ? 'অনুমোদন দেওয়া হয়েছে।' : 'বাতিল করা হয়েছে।');
    }
}
