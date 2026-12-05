<?php

namespace App\Support;

use App\Models\StoreItem;

/**
 * Store item codes are unique per factory and follow KnitKhata's category prefixes.
 */
class StoreItemCode
{
    private const CATEGORY_PREFIXES = [
        'নিডল ও সিংকার' => 'n',
        'নিটিং অয়েল' => 'o',
        'স্পেয়ার পার্টস' => 'p',
        'ইলেকট্রিক গুডস' => 'e',
    ];

    public static function next(int $factoryId, string $category): string
    {
        $prefix = self::CATEGORY_PREFIXES[$category] ?? 's';
        $used = StoreItem::where('factory_id', $factoryId)
            ->pluck('item_code')
            ->map(fn (string $code): string => strtolower($code))
            ->flip();

        $number = StoreItem::where('factory_id', $factoryId)->where('item_code', 'like', "{$prefix}%")->count() + 1;
        while ($used->has($prefix.$number)) {
            $number++;
        }

        return $prefix.$number;
    }
}
