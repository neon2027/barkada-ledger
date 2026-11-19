<?php

namespace App\Models;

use Database\Factories\BarkadaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

#[Fillable(['owner_id', 'name', 'invite_code', 'invite_code_digest'])]
#[Hidden(['invite_code', 'invite_code_digest'])]
class Barkada extends Model
{
    /** @use HasFactory<BarkadaFactory> */
    use HasFactory;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['invite_code' => 'encrypted'];
    }

    /** @return BelongsToMany<User, $this> */
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    /** @return HasMany<Outing, $this> */
    public function outings(): HasMany
    {
        return $this->hasMany(Outing::class);
    }

    public function hasMember(User $user): bool
    {
        return $this->members()->whereKey($user->id)->exists();
    }

    /** @return array{invite_code: string, invite_code_digest: string} */
    public static function newInviteCode(): array
    {
        $code = Str::upper(Str::random(16));

        return [
            'invite_code' => $code,
            'invite_code_digest' => hash('sha256', $code),
        ];
    }
}
