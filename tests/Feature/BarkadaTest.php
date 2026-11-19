<?php

use App\Models\Barkada;
use App\Models\Outing;
use App\Models\Ride;
use App\Models\RideShare;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('verified friends can create and join a private Barkada', function () {
    $owner = User::factory()->create();
    $friend = User::factory()->create();

    $response = $this->actingAs($owner)->post(route('barkadas.store'), [
        'name' => 'Weekend Crew',
        'owner_id' => $friend->id,
    ]);
    $group = Barkada::query()->sole();

    $response->assertRedirectToRoute('barkadas.show', $group);
    expect($group->owner_id)->toBe($owner->id);
    expect($group->hasMember($owner))->toBeTrue();

    $this->get(route('barkadas.show', $group))->assertInertia(fn (Assert $page) => $page
        ->component('barkadas/show')
        ->where('invite_code', $group->invite_code)
        ->where('invite_qr', fn (string $image): bool => str_starts_with($image, 'data:image/svg+xml;base64,'))
        ->has('members', 1)
        ->missing('members.0.email'));

    $this->actingAs($friend)->get(route('barkadas.show', $group))->assertNotFound();

    $this->post(route('barkadas.join'), ['invite_code' => strtolower($group->invite_code)])
        ->assertRedirectToRoute('barkadas.show', $group);
    $this->post(route('barkadas.join'), ['invite_code' => $group->invite_code])
        ->assertRedirectToRoute('barkadas.show', $group);

    expect($group->members()->count())->toBe(2);

    $this->get(route('barkadas.show', $group))->assertInertia(fn (Assert $page) => $page
        ->has('members', 2)
        ->where('invite_code', null)
        ->where('invite_qr', null));
});

test('a QR invite opens a prefilled dashboard after sign-in without automatically joining', function () {
    $group = Barkada::factory()->create();
    $friend = User::factory()->create();
    $invite = route('dashboard', ['invite_code' => $group->invite_code]);

    $this->get($invite)->assertRedirectToRoute('login');
    $this->post(route('login.store'), ['email' => $friend->email, 'password' => 'password'])
        ->assertRedirect($invite);
    $this->get($invite)->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('invite_code', $group->invite_code));

    expect($group->hasMember($friend))->toBeFalse();

    $this->from($invite)->post(route('barkadas.join'), ['invite_code' => $group->invite_code])
        ->assertRedirectToRoute('barkadas.show', $group);

    expect($group->hasMember($friend))->toBeTrue();
});

test('the dashboard ignores malformed invite links', function (string|array $code) {
    $friend = User::factory()->create();

    $this->actingAs($friend)->get(route('dashboard', ['invite_code' => $code]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('invite_code', null));
})->with([
    'invalid value' => 'not-an-invite',
    'array value' => [['ABCDEFGHIJKLMNOP']],
]);

test('private group responses cannot be cached or restored from history after signing out', function () {
    $owner = User::factory()->create();
    $group = Barkada::factory()->create(['owner_id' => $owner->id]);

    $response = $this->actingAs($owner)->get(route('barkadas.show', $group));

    expect($response->headers->hasCacheControlDirective('no-store'))->toBeTrue();
    $response->assertInertia(fn (Assert $page) => expect($page->toArray()['encryptHistory'])->toBeTrue());

    $this->post(route('logout'))->assertRedirectToRoute('home');
    $this->get(route('home'))->assertInertia(fn (Assert $page) => expect($page->toArray()['clearHistory'])->toBeTrue());
    $this->get(route('barkadas.show', $group))->assertRedirectToRoute('login');
});

test('only the owner can reset the code and the old code stops working', function () {
    $group = Barkada::factory()->create();
    $member = User::factory()->create();
    $outsider = User::factory()->create();
    $group->members()->attach($member);
    $oldCode = $group->invite_code;

    $this->actingAs($member)->patch(route('barkadas.invite.update', $group))->assertForbidden();
    $this->actingAs(User::findOrFail($group->owner_id))->patch(route('barkadas.invite.update', $group))
        ->assertRedirectToRoute('barkadas.show', $group);

    expect($group->refresh()->invite_code)->not->toBe($oldCode);
    expect($group->hasMember($member))->toBeTrue();

    $this->actingAs($outsider)->from(route('dashboard'))
        ->post(route('barkadas.join'), ['invite_code' => $oldCode])
        ->assertSessionHasErrors(['invite_code' => 'This invite code is invalid. Ask the group owner for their current code.']);

    expect($group->hasMember($outsider))->toBeFalse();

    $this->post(route('barkadas.join'), ['invite_code' => $group->invite_code])
        ->assertRedirectToRoute('barkadas.show', $group);
});

test('an unverified account cannot join a Barkada', function () {
    $group = Barkada::factory()->create();
    $friend = User::factory()->unverified()->create();

    $this->actingAs($friend)->post(route('barkadas.join'), ['invite_code' => $group->invite_code])
        ->assertRedirectToRoute('verification.notice');

    expect($group->hasMember($friend))->toBeFalse();
});

test('deleting the group owner transfers ownership and anonymizes preserved fare history', function () {
    $owner = User::factory()->create();
    $oldestMember = User::factory()->create();
    $newMember = User::factory()->create();
    $group = Barkada::factory()->create(['owner_id' => $owner->id]);
    $soloGroup = Barkada::factory()->create(['owner_id' => $owner->id]);
    $oldCode = $group->invite_code;
    $group->members()->attach($oldestMember);
    $group->members()->attach($newMember);
    $outing = Outing::factory()->for($group)->create();
    $ride = Ride::factory()->for($outing)->create(['booker_id' => $owner->id]);
    $share = RideShare::factory()->for($ride)->create(['amount_centavos' => 25_000]);
    RideShare::factory()->for($ride)->create([
        'user_id' => $oldestMember->id,
        'is_booker_share' => false,
        'amount_centavos' => 25_000,
    ]);

    $this->actingAs($owner)->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertRedirect('/');

    $this->assertModelMissing($owner);
    $this->assertModelMissing($soloGroup);
    expect($group->refresh()->owner_id)->toBe($oldestMember->id);
    expect($group->invite_code)->not->toBe($oldCode);
    expect($ride->refresh()->booker_id)->toBeNull();
    expect($share->refresh()->user_id)->toBeNull();
    expect($share->amount_centavos)->toBe(25_000);

    $this->actingAs($oldestMember)->get(route('barkadas.outings.show', [$group, $outing]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('rides.0.booker', null)
            ->where('rides.0.can_manage', false)
            ->where('rides.0.shares.0.rider', null)
            ->where('rides.0.shares.0.amount_centavos', 25_000));
    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('balances.you_owe_centavos', 0)
        ->has('payments.items', 0));
});
