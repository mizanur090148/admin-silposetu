<?php

namespace App\Http\Middleware;

use App\Support\AdminAccess;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminModuleAccess
{
    /**
     * Reading needs "view" on the module; anything that changes data needs "edit".
     */
    public function handle(Request $request, Closure $next, string $module): Response
    {
        $level = $request->isMethodSafe() ? 'view' : 'edit';

        if (AdminAccess::can($request->user(), $module, $level)) {
            return $next($request);
        }

        $message = $level === 'view'
            ? 'আপনার ভূমিকায় এই পাতা দেখার অনুমতি নেই।'
            : 'আপনার ভূমিকায় এই পাতা শুধু দেখা যায়, বদলানো যায় না।';

        if ($request->expectsJson()) {
            abort(403, $message);
        }

        return redirect()->route('admin.dashboard')->with('error', $message);
    }
}
