<?php

namespace App\Support;

use App\Models\Factory;
use App\Models\User;

/**
 * KnitKhata lets only the user named in `factories.owner_id` manage the factory
 * team, so that column and `users.is_owner` have to agree.
 */
class FactoryOwnership
{
    /**
     * Apply the factory's current owner to the user records.
     */
    public static function sync(Factory $factory, ?int $previousOwnerId = null): void
    {
        $ownerId = $factory->owner_id ? (int) $factory->owner_id : null;

        if ($previousOwnerId && $previousOwnerId !== $ownerId) {
            self::release($previousOwnerId);
        }

        $owner = $ownerId ? User::find($ownerId) : null;
        if (! $owner) {
            return;
        }

        $ownsCurrentFactory = $owner->factory_id
            && Factory::whereKey($owner->factory_id)->where('owner_id', $owner->id)->exists();

        if (! $ownsCurrentFactory) {
            $owner->factory_id = $factory->id;
        }

        if ((int) $owner->factory_id === (int) $factory->id) {
            $owner->is_owner = true;
        }

        $owner->save();
    }

    /**
     * Drop the owner flag from a user who no longer owns any factory.
     */
    public static function release(int $userId): void
    {
        if (! Factory::where('owner_id', $userId)->exists()) {
            User::whereKey($userId)->update(['is_owner' => false]);
        }
    }
}
