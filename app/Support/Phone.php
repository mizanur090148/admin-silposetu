<?php

namespace App\Support;

class Phone
{
    /**
     * Mirrors KnitKhata's `Access::normalizePhone()` so that both apps compare
     * mobile numbers the same way (Bengali digits, separators, +88 prefix).
     */
    public static function normalize(?string $phone): string
    {
        $clean = str_replace(
            ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'],
            ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
            trim((string) $phone)
        );
        $clean = (string) preg_replace('/[\s\-()]/', '', $clean);

        return (string) preg_replace('/^\+?88(?=01)/', '', $clean);
    }
}
