<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Factory;
use App\Models\SupportTicket;
use App\Support\DocumentNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SupportTicketController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Support/Index', [
            'tickets' => SupportTicket::with('factory:id,code,name')->latest('id')->limit(200)->get()->makeHidden('messages_json'),
            'factories' => Factory::orderBy('name')->get(['id', 'code', 'name']),
            'summary' => [
                'open' => SupportTicket::where('status', 'open')->count(),
                'pending' => SupportTicket::where('status', 'pending')->count(),
            ],
        ]);
    }

    public function show(int $id): Response
    {
        return Inertia::render('Admin/Support/Show', [
            'ticket' => SupportTicket::with('factory:id,code,name')->findOrFail($id),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'factory_id' => ['nullable', 'integer', 'exists:factories,id'],
            'from_name' => ['required', 'string', 'max:120'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'subject' => ['required', 'string', 'max:255'],
            'priority' => ['required', 'string', Rule::in(['high', 'normal', 'low'])],
            'message' => ['required', 'string', 'max:2000'],
        ]);

        $ticket = SupportTicket::create([
            'ticket_no' => DocumentNumber::next(SupportTicket::class, 'ticket_no', 'T-', 4, 1000),
            'factory_id' => $validated['factory_id'] ?? null,
            'from_name' => $validated['from_name'],
            'contact_name' => $validated['contact_name'] ?? null,
            'subject' => $validated['subject'],
            'priority' => $validated['priority'],
            'status' => 'open',
            'messages_json' => [['s' => 'f', 'who' => $validated['contact_name'] ?: $validated['from_name'], 'txt' => $validated['message'], 'at' => now()->toIso8601String()]],
        ]);

        return redirect()->route('admin.support.show', $ticket->id)->with('success', "টিকিট {$ticket->ticket_no} খোলা হয়েছে।");
    }

    public function reply(Request $request, int $id): RedirectResponse
    {
        $ticket = SupportTicket::findOrFail($id);
        $validated = $request->validate(['message' => ['required', 'string', 'max:2000']]);

        $messages = $ticket->messages_json ?? [];
        $messages[] = ['s' => 'a', 'who' => $request->user()->name, 'txt' => $validated['message'], 'at' => now()->toIso8601String()];

        $ticket->update(['messages_json' => $messages, 'status' => 'pending']);

        return back()->with('success', 'উত্তর যোগ হয়েছে।');
    }

    public function close(int $id): RedirectResponse
    {
        $ticket = SupportTicket::findOrFail($id);
        $ticket->update(['status' => 'closed']);

        return back()->with('success', "টিকিট {$ticket->ticket_no} বন্ধ হয়েছে।");
    }
}
