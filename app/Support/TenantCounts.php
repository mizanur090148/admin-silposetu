<?php

namespace App\Support;

use App\Models\Factory;
use App\Models\Supplier;
use App\Models\Vendor;

class TenantCounts
{
    /**
     * @return array{factories: int, vendors: int, suppliers: int}
     */
    public static function all(): array
    {
        return [
            'factories' => Factory::count(),
            'vendors' => Vendor::count(),
            'suppliers' => Supplier::count(),
        ];
    }
}
