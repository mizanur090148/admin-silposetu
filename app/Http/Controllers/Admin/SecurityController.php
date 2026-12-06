<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SecurityController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));
        $perPage = min(max((int) $request->input('per_page', 20), 5), 100);

        $logs = AuditLog::query()
            ->whereIn('type', ['action', 'login'])
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('actor_name', 'like', "%{$search}%")
                        ->orWhere('action', 'like', "%{$search}%")
                        ->orWhere('target', 'like', "%{$search}%")
                        ->orWhere('ip', 'like', "%{$search}%");
                });
            })
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/Security/Index', [
            'logs' => $logs,
            'failedLogins' => AuditLog::where('type', 'login_failed')->latest('id')->limit(15)->get(['id', 'target', 'ip', 'created_at']),
            'summary' => [
                'actions_today' => AuditLog::where('type', 'action')->where('created_at', '>=', now()->startOfDay())->count(),
                'logins_today' => AuditLog::where('type', 'login')->where('created_at', '>=', now()->startOfDay())->count(),
                'failed_24h' => AuditLog::where('type', 'login_failed')->where('created_at', '>=', now()->subDay())->count(),
            ],
            'filters' => ['search' => $search, 'per_page' => $perPage],
        ]);
    }
}
