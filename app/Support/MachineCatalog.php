<?php

namespace App\Support;

use App\Models\FactoryMachine;

/**
 * Machine codes, defaults and spec labels as KnitKhata's "My Machines" builds them.
 */
class MachineCatalog
{
    public const CIRCULAR_DEFAULT_DIA = 30;

    public static function defaultGauge(string $knitType): int
    {
        return $knitType === 'f' ? 14 : 24;
    }

    public static function defaultCapacityKg(string $knitType): int
    {
        return $knitType === 'f' ? 80 : 190;
    }

    public static function defaultPrefix(string $knitType): string
    {
        return $knitType === 'f' ? 'F' : 'M';
    }

    public static function specLabel(string $knitType, ?int $dia, int $gauge, ?string $explicit = null): string
    {
        $trimmed = trim((string) $explicit);
        if ($trimmed !== '') {
            return $trimmed;
        }

        if ($knitType === 'f') {
            return $dia ? "{$dia}\" ফ্ল্যাট · {$gauge}G" : "ফ্ল্যাট · {$gauge}G";
        }

        return $dia ? "{$dia}\" × {$gauge}G" : "{$gauge}G";
    }

    public static function nextCode(int $factoryId, string $prefix): string
    {
        $used = FactoryMachine::where('factory_id', $factoryId)
            ->pluck('code')
            ->map(fn (string $code): string => strtoupper($code))
            ->flip();

        $prefix = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', $prefix)) ?: 'M';
        $number = 1;

        do {
            $code = $prefix.'-'.str_pad((string) $number++, 2, '0', STR_PAD_LEFT);
        } while ($used->has($code));

        return $code;
    }
}
