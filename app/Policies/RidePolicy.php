<?php

namespace App\Policies;

use App\Models\Ride;
use App\Models\User;

class RidePolicy
{
    public function update(User $user, Ride $ride): bool
    {
        return $ride->booker_id === $user->id;
    }
}
