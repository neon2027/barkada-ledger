<?php

namespace App\Http\Controllers;

use App\Http\Requests\JoinBarkadaRequest;
use App\Http\Requests\StoreBarkadaRequest;
use App\Models\Barkada;
use App\Models\Outing;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BarkadaController extends Controller
{
    public function store(StoreBarkadaRequest $request): RedirectResponse
    {
        $barkada = DB::transaction(function () use ($request): Barkada {
            $user = $request->user();
            $barkada = Barkada::query()->create([
                'name' => (string) $request->string('name'),
                'owner_id' => $user->id,
                ...Barkada::newInviteCode(),
            ]);

            $barkada->members()->attach($user);

            return $barkada;
        });

        return to_route('barkadas.show', $barkada);
    }

    public function join(JoinBarkadaRequest $request): RedirectResponse
    {
        $barkada = DB::transaction(function () use ($request): Barkada {
            $digest = hash('sha256', $request->string('invite_code')->upper()->toString());
            $barkada = Barkada::query()->where('invite_code_digest', $digest)->lockForUpdate()->first();

            if ($barkada === null) {
                throw ValidationException::withMessages(['invite_code' => 'This invite code is invalid. Ask the group owner for their current code.']);
            }

            $barkada->members()->syncWithoutDetaching([$request->user()->id]);

            return $barkada;
        }, attempts: 3);

        return to_route('barkadas.show', $barkada);
    }

    public function show(Request $request, Barkada $barkada): Response
    {
        $inviteCode = $request->user()->can('rotateInvite', $barkada) ? $barkada->invite_code : null;
        $outings = $barkada->outings()
            ->withCount('rides')
            ->orderByDesc('outing_date')
            ->orderByDesc('id')
            ->simplePaginate(12);

        return Inertia::render('barkadas/show', [
            'barkada' => $barkada->only(['id', 'name', 'owner_id']),
            'invite_code' => $inviteCode,
            'invite_qr' => $inviteCode === null ? null : $this->inviteQr($inviteCode),
            'members' => $barkada->members()->orderBy('name')->orderBy('users.id')->get(['users.id', 'name'])->map->only(['id', 'name']),
            'outings' => [
                'items' => $outings->getCollection()->toBase()->map(fn (Outing $outing): array => [
                    'id' => $outing->id,
                    'name' => $outing->name,
                    'date' => $outing->outing_date->toDateString(),
                    'rides_count' => $outing->rides_count,
                ]),
                'page' => $outings->currentPage(),
                'has_more' => $outings->hasMorePages(),
            ],
        ]);
    }

    public function rotateInvite(Barkada $barkada): RedirectResponse
    {
        DB::transaction(function () use ($barkada): void {
            $barkada->refreshForUpdate();
            Gate::authorize('rotateInvite', $barkada);
            $barkada->update(Barkada::newInviteCode());
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'New invite code created.']);

        return to_route('barkadas.show', $barkada);
    }

    private function inviteQr(string $code): string
    {
        $url = route('dashboard', ['invite_code' => $code]);
        $renderer = new ImageRenderer(new RendererStyle(256), new SvgImageBackEnd);
        $svg = (new Writer($renderer))->writeString($url);

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }
}
