<?php

namespace App\Policies;

use App\Models\Barkada;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class BarkadaPolicy
{
    public function view(User $user, Barkada $barkada): Response
    {
        return $barkada->hasMember($user) ? Response::allow() : Response::denyAsNotFound();
    }

    public function rotateInvite(User $user, Barkada $barkada): bool
    {
        return $barkada->owner_id === $user->id;
    }
}
