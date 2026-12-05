<?php

namespace App\Support;

use App\Models\Party;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * KnitKhata lets a vendor login see a factory ledger only when an active
 * vendor party carries the same mobile number. Names are never matched.
 */
class VendorAccess
{
    private const MIN_PHONE_LENGTH = 11;

    /**
     * Attach a `vendor_logins` list to every party.
     *
     * @param  iterable<Party>  $parties
     */
    public static function attachLogins(iterable $parties): void
    {
        $logins = User::query()
            ->where('role', 'ven')
            ->where('is_active', true)
            ->get(['id', 'name', 'phone'])
            ->groupBy(fn (User $user): string => Phone::normalize($user->phone));

        foreach ($parties as $party) {
            $key = self::matchKey($party->phone);
            $linked = $party->type === 'ven' && $party->is_active && $key !== null
                ? $logins->get($key, new Collection)
                : new Collection;

            $party->setAttribute('vendor_logins', $linked->values()->toArray());
        }
    }

    /**
     * Attach a `linked_parties` list to every user.
     *
     * @param  iterable<User>  $users
     */
    public static function attachParties(iterable $users): void
    {
        $parties = Party::query()
            ->with('factory:id,code,name')
            ->where('type', 'ven')
            ->where('is_active', true)
            ->whereNotNull('phone')
            ->get(['id', 'factory_id', 'code', 'name', 'phone'])
            ->groupBy(fn (Party $party): string => Phone::normalize($party->phone));

        foreach ($users as $user) {
            $key = self::matchKey($user->phone);
            $linked = $user->role === 'ven' && $user->is_active && $key !== null
                ? $parties->get($key, new Collection)
                : new Collection;

            $user->setAttribute('linked_parties', $linked->map(fn (Party $party): array => [
                'id' => $party->id,
                'code' => $party->code,
                'name' => $party->name,
                'factory_code' => $party->factory?->code,
                'factory_name' => $party->factory?->name,
            ])->values()->all());
        }
    }

    private static function matchKey(?string $phone): ?string
    {
        $normalized = Phone::normalize($phone);

        return strlen($normalized) >= self::MIN_PHONE_LENGTH ? $normalized : null;
    }
}
