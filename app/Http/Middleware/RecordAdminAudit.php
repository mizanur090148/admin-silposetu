<?php

namespace App\Http\Middleware;

use App\Support\Audit;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RecordAdminAudit
{
    /**
     * Every admin change that went through is written to the audit log with its route and target ids.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->isMethodSafe() || $response->getStatusCode() >= 400 || ! $request->route()?->getName()) {
            return $response;
        }

        $target = collect($request->route()->parameters())
            ->map(fn (mixed $value, string $key): string => "{$key}={$value}")
            ->implode(', ');

        Audit::record($request->user(), $request->route()->getName(), $target !== '' ? $target : null, 'action', $request);

        return $response;
    }
}
