<?php

namespace App\Support;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;

class Audit
{
    public static function record(?User $user, string $action, ?string $target = null, string $type = 'action', ?Request $request = null): void
    {
        $request ??= request();

        AuditLog::create([
            'user_id' => $user?->id,
            'actor_name' => $user?->name,
            'type' => $type,
            'action' => $action,
            'target' => $target,
            'ip' => $request->ip(),
        ]);
    }
}
