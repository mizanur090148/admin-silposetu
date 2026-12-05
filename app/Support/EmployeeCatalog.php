<?php

namespace App\Support;

use App\Models\Employee;

/**
 * Employee types, shifts and ID numbering shared with KnitKhata.
 */
class EmployeeCatalog
{
    /**
     * @var array<string, array{prefix: string, start: int, label: string}>
     */
    public const TYPES = [
        'operator' => ['prefix' => 'OP', 'start' => 101, 'label' => 'অপারেটর'],
        'helper' => ['prefix' => 'HLP', 'start' => 201, 'label' => 'হেল্পার'],
        'supervisor' => ['prefix' => 'SUP', 'start' => 301, 'label' => 'সুপারভাইজার'],
        'master' => ['prefix' => 'MST', 'start' => 401, 'label' => 'নিটিং মাস্টার'],
        'qc' => ['prefix' => 'QC', 'start' => 501, 'label' => 'কিউসি ইন্সপেক্টর'],
        'staff' => ['prefix' => 'STF', 'start' => 601, 'label' => 'অফিস স্টাফ'],
    ];

    /**
     * @var list<string>
     */
    public const SHIFTS = ['A', 'B', 'C', 'Day', 'Night'];

    /**
     * @var list<string>
     */
    public const STATUSES = ['active', 'on_leave', 'inactive'];

    public const WORKING_DAYS_PER_MONTH = 26;

    public static function nextIdNo(int $factoryId, string $type): string
    {
        $meta = self::TYPES[$type] ?? ['prefix' => 'EMP', 'start' => 701];

        $used = Employee::withTrashed()
            ->where('factory_id', $factoryId)
            ->pluck('id_no')
            ->filter()
            ->map(fn (string $idNo): string => strtoupper($idNo))
            ->flip();

        $number = $meta['start'];
        while ($used->has("{$meta['prefix']}-{$number}")) {
            $number++;
        }

        return "{$meta['prefix']}-{$number}";
    }
}
