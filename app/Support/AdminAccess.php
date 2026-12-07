<?php

namespace App\Support;

use App\Models\User;

/**
 * What each admin team role may view or change, as laid out in the KnitKhata control panel design.
 * An admin without a role (every admin created before roles existed) keeps full access.
 */
class AdminAccess
{
    /**
     * @var array<string, string>
     */
    public const MODULES = [
        'dash' => 'ড্যাশবোর্ড',
        'tenants' => 'ফ্যাক্টরি, ভেন্ডর, সাপ্লায়ার ও ইউজার',
        'erp' => 'ফ্যাক্টরির ডেটা (ERP)',
        'market' => 'মার্কেটপ্লেস, বিজ্ঞাপন ও চাকরি',
        'partners' => 'পার্টনার ও কমিশন',
        'billing' => 'সাবস্ক্রিপশন ও পেমেন্ট',
        'support' => 'সাপোর্ট টিকিট',
        'comms' => 'ঘোষণা',
        'mod' => 'অনুমোদন ও অভিযোগ',
        'plans' => 'প্যাকেজ ও দাম',
        'gifts' => 'ওয়েবসাইট ও ইমেইল উপহার',
        'reports' => 'রিপোর্ট',
        'master' => 'মাস্টার ডেটা',
        'system' => 'সিস্টেম',
        'team' => 'অ্যাডমিন টিম',
        'security' => 'নিরাপত্তা ও অডিট লগ',
    ];

    /**
     * @var array<string, array{name: string, permissions: array<string, string>}>
     */
    public const ROLES = [
        'super' => [
            'name' => 'সুপার অ্যাডমিন',
            'permissions' => ['mod' => 'edit', 'plans' => 'edit', 'gifts' => 'edit', 'reports' => 'edit', 'dash' => 'edit', 'tenants' => 'edit', 'erp' => 'edit', 'market' => 'edit', 'partners' => 'edit', 'billing' => 'edit', 'support' => 'edit', 'comms' => 'edit', 'master' => 'edit', 'system' => 'edit', 'team' => 'edit', 'security' => 'edit'],
        ],
        'ops' => [
            'name' => 'অপারেশন ম্যানেজার',
            'permissions' => ['mod' => 'edit', 'plans' => 'view', 'gifts' => 'edit', 'reports' => 'view', 'dash' => 'view', 'tenants' => 'edit', 'erp' => 'edit', 'market' => 'edit', 'partners' => 'view', 'billing' => 'view', 'support' => 'edit', 'comms' => 'edit', 'master' => 'edit', 'system' => 'view', 'team' => 'none', 'security' => 'view'],
        ],
        'acc' => [
            'name' => 'অ্যাকাউন্টস',
            'permissions' => ['mod' => 'none', 'plans' => 'view', 'gifts' => 'view', 'reports' => 'view', 'dash' => 'view', 'tenants' => 'view', 'erp' => 'view', 'market' => 'none', 'partners' => 'edit', 'billing' => 'edit', 'support' => 'view', 'comms' => 'none', 'master' => 'none', 'system' => 'none', 'team' => 'none', 'security' => 'none'],
        ],
        'sup' => [
            'name' => 'সাপোর্ট',
            'permissions' => ['mod' => 'view', 'plans' => 'none', 'gifts' => 'view', 'reports' => 'none', 'dash' => 'view', 'tenants' => 'view', 'erp' => 'view', 'market' => 'view', 'partners' => 'none', 'billing' => 'view', 'support' => 'edit', 'comms' => 'view', 'master' => 'none', 'system' => 'none', 'team' => 'none', 'security' => 'none'],
        ],
        'modr' => [
            'name' => 'কনটেন্ট মডারেটর',
            'permissions' => ['mod' => 'edit', 'plans' => 'none', 'gifts' => 'none', 'reports' => 'none', 'dash' => 'view', 'tenants' => 'none', 'erp' => 'none', 'market' => 'edit', 'partners' => 'none', 'billing' => 'none', 'support' => 'view', 'comms' => 'none', 'master' => 'edit', 'system' => 'none', 'team' => 'none', 'security' => 'none'],
        ],
    ];

    public static function roleKey(?User $user): string
    {
        return $user && isset(self::ROLES[(string) $user->admin_role]) ? (string) $user->admin_role : 'super';
    }

    /**
     * @return array<string, string>
     */
    public static function permissionsFor(?User $user): array
    {
        return self::ROLES[self::roleKey($user)]['permissions'];
    }

    public static function can(?User $user, string $module, string $level = 'view'): bool
    {
        $permission = self::permissionsFor($user)[$module] ?? 'none';

        return $level === 'view' ? $permission !== 'none' : $permission === 'edit';
    }
}
