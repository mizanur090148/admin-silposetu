<?php

namespace App\Support;

use App\Models\SystemSetting;

/**
 * Which plan includes which feature, as laid out in the KnitKhata control panel design.
 */
class PlanFeatures
{
    /**
     * @var list<string>
     */
    public const PLAN_CODES = ['s', 'g', 'p', 'e'];

    /**
     * @var array<string, array<string, string>>
     */
    public const GROUPS = [
        'কাজের মূল অংশ' => ['orders' => 'অর্ডার ও জব কার্ড', 'prod' => 'প্রোডাকশন এন্ট্রি (রোল)', 'qc' => 'QC ও ফল্ট', 'challan' => 'চালান ও ডেলিভারি', 'bill' => 'বিল ও পেমেন্ট', 'yarn' => 'সুতার হিসাব', 'vendor' => 'ভেন্ডর ও সাপ্লায়ার যুক্ত করা', 'report' => 'রিপোর্ট ও প্রিন্ট'],
        'যোগাযোগ' => ['msg' => 'মেসেজ', 'voice' => 'ভয়েস মেসেজ', 'call' => 'অডিও ও ভিডিও কল'],
        'বড় ফ্যাক্টরির জন্য' => ['hajira' => 'হাজিরা', 'beton' => 'বেতন', 'pi' => 'PI (প্রোফর্মা ইনভয়েস)', 'lc' => 'ব্যাংক LC'],
        'বাজার' => ['freem' => 'খালি মেশিনের বিজ্ঞাপন', 'jobs' => 'চাকরির বিজ্ঞাপন'],
        'সাপোর্ট ও উপহার' => ['vip' => 'বিশেষ সাপোর্ট (আলাদা লোক)', 'gift' => 'বার্ষিকে ফ্রি ওয়েবসাইট ও ইমেইল'],
    ];

    /**
     * @return list<string>
     */
    public static function keys(): array
    {
        return array_merge(...array_values(array_map(array_keys(...), self::GROUPS)));
    }

    /**
     * @return array<string, array<string, bool>>
     */
    public static function matrix(): array
    {
        $saved = SystemSetting::read('plan_features', []);
        $matrix = [];

        foreach (self::PLAN_CODES as $plan) {
            foreach (self::keys() as $feature) {
                $default = match (true) {
                    in_array($feature, ['vip', 'gift'], true) => in_array($plan, ['p', 'e'], true),
                    in_array($feature, ['hajira', 'beton', 'pi', 'lc'], true) => $plan !== 's',
                    default => true,
                };
                $matrix[$plan][$feature] = (bool) ($saved[$plan][$feature] ?? $default);
            }
        }

        return $matrix;
    }

    /**
     * Zero means unlimited.
     *
     * @return array<string, array{users: int, gb: int}>
     */
    public static function limits(): array
    {
        $defaults = [
            's' => ['users' => 5, 'gb' => 5],
            'g' => ['users' => 15, 'gb' => 15],
            'p' => ['users' => 30, 'gb' => 40],
            'e' => ['users' => 0, 'gb' => 100],
        ];

        return array_replace($defaults, SystemSetting::read('plan_limits', []));
    }
}
