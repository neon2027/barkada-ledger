<?php

namespace App\Actions;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class DeleteAccount
{
    public function handle(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $groups = $user->barkadas()->orderBy('barkadas.id')->lockForUpdate()->get();

            foreach ($groups as $group) {
                if ($group->owner_id !== $user->id) {
                    continue;
                }

                $successor = $group->members()->whereKeyNot($user->id)->orderByPivot('id')->first();

                if ($successor === null) {
                    $group->delete();
                } else {
                    $group->update(['owner_id' => $successor->id, ...$group->newInviteCode()]);
                }
            }

            $user->delete();
        }, attempts: 3);
    }
}
