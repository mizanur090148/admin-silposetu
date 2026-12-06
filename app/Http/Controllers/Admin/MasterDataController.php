<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MasterItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MasterDataController extends Controller
{
    public function index(): Response
    {
        if (! MasterItem::exists()) {
            foreach (MasterItem::DEFAULTS as $list => $values) {
                foreach ($values as $value) {
                    MasterItem::create(['list' => $list, 'value' => $value]);
                }
            }
        }

        $items = MasterItem::orderBy('id')->get(['id', 'list', 'value'])->groupBy('list');

        return Inertia::render('Admin/MasterData/Index', [
            'lists' => collect(MasterItem::LISTS)->map(fn (string $title, string $key): array => [
                'title' => $title,
                'items' => $items->get($key, collect())->values(),
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'list' => ['required', 'string', Rule::in(array_keys(MasterItem::LISTS))],
            'value' => ['required', 'string', 'max:120', Rule::unique('master_items', 'value')->where('list', $request->input('list'))],
        ]);

        MasterItem::create(['list' => $validated['list'], 'value' => trim($validated['value'])]);

        return back()->with('success', 'তালিকায় যোগ হয়েছে।');
    }

    public function destroy(int $id): RedirectResponse
    {
        MasterItem::findOrFail($id)->delete();

        return back()->with('success', 'তালিকা থেকে বাদ দেওয়া হয়েছে। পুরোনো রেকর্ডে এটা থেকে যাবে।');
    }
}
