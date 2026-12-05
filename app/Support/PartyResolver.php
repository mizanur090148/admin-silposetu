<?php

namespace App\Support;

use App\Models\Party;

/**
 * Orders must always point at a party row: KnitKhata scopes what a vendor can
 * see by `party_id`.
 */
class PartyResolver
{
    /**
     * Find the factory's party by code or name, creating a vendor party when neither matches.
     */
    public static function resolve(int $factoryId, string $codeOrName): Party
    {
        $input = trim($codeOrName);

        $byCode = Party::withTrashed()->where('factory_id', $factoryId)->where('code', $input)->first();
        if ($byCode) {
            if ($byCode->trashed()) {
                $byCode->restore();
            }

            return $byCode;
        }

        $byName = Party::where('factory_id', $factoryId)
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($input)])
            ->first();
        if ($byName) {
            return $byName;
        }

        $looksLikeCode = preg_match('/^[A-Za-z0-9_-]{1,40}$/', $input) === 1;

        return Party::create([
            'factory_id' => $factoryId,
            'code' => $looksLikeCode ? $input : 'p'.substr((string) time(), -6).random_int(10, 99),
            'name' => $input,
            'type' => 'ven',
            'default_rate_tk' => 14,
            'payment_terms' => 'বিলের ৩০ দিনের মধ্যে',
            'opening_balance' => 0,
            'added_date' => now()->toDateString(),
            'is_active' => true,
        ]);
    }
}
