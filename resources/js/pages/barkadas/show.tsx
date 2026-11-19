import { Form, Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarDays,
    Check,
    Copy,
    KeyRound,
    Plus,
    QrCode,
    UsersRound,
} from 'lucide-react';
import { useState } from 'react';
import { HistoryPager } from '@/components/barkada/history-pager';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useClipboard } from '@/hooks/use-clipboard';
import { formatOutingDate, manilaToday } from '@/lib/barkada';
import { dashboard } from '@/routes';
import { show as showBarkada } from '@/routes/barkadas';
import { update as resetInvite } from '@/routes/barkadas/invite';
import {
    show as showOuting,
    store as storeOuting,
} from '@/routes/barkadas/outings';
import type { Barkada, Member, Outing, PageList } from '@/types/barkada';

type Props = {
    barkada: Pick<Barkada, 'id' | 'name' | 'owner_id'>;
    invite_code: string | null;
    invite_qr: string | null;
    members: Member[];
    outings: PageList<Outing & { rides_count: number }>;
};

export default function ShowBarkada({
    barkada,
    invite_code,
    invite_qr,
    members,
    outings,
}: Props) {
    return (
        <div className="mx-auto grid w-full max-w-6xl gap-8 p-4 sm:p-8 lg:gap-10 lg:p-10">
            <Head title={barkada.name} />
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                    <p className="mb-2 flex items-center gap-2 text-sm font-medium text-barkada-income">
                        <UsersRound className="size-4" aria-hidden="true" />{' '}
                        Barkada
                    </p>
                    <h1 className="text-4xl font-semibold tracking-tight wrap-break-word">
                        {barkada.name}
                    </h1>
                </div>
                <NewOuting barkadaId={barkada.id} />
            </div>

            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
                <section
                    aria-labelledby="outing-history"
                    className="grid gap-3"
                >
                    <h2
                        id="outing-history"
                        className="text-xl font-semibold tracking-tight"
                    >
                        Outing history
                    </h2>
                    {outings.items.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                            {outings.page === 1
                                ? 'Start an outing to log rides and split fares.'
                                : 'There are no more outings on this page.'}
                        </p>
                    ) : (
                        <ul className="grid gap-2">
                            {outings.items.map((outing) => (
                                <li key={outing.id}>
                                    <Link
                                        href={showOuting({
                                            barkada: barkada.id,
                                            outing: outing.id,
                                        })}
                                        className="group flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2"
                                    >
                                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                                            <CalendarDays
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <span className="min-w-0 grow">
                                            <span className="block font-medium wrap-break-word">
                                                {outing.name}
                                            </span>
                                            <span className="block text-sm text-muted-foreground">
                                                {formatOutingDate(outing.date)}{' '}
                                                · {outing.rides_count}{' '}
                                                {outing.rides_count === 1
                                                    ? 'ride'
                                                    : 'rides'}
                                            </span>
                                        </span>
                                        <ArrowRight
                                            aria-hidden="true"
                                            className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    <HistoryPager
                        page={outings.page}
                        hasMore={outings.has_more}
                        href={(page) =>
                            showBarkada.url(barkada.id, { query: { page } })
                        }
                    />
                </section>

                <div className="grid gap-6">
                    {invite_code && invite_qr && (
                        <InviteCode
                            key={invite_code}
                            barkadaId={barkada.id}
                            code={invite_code}
                            qr={invite_qr}
                        />
                    )}
                    <section
                        aria-labelledby="member-list"
                        className="grid gap-3"
                    >
                        <h2
                            id="member-list"
                            className="text-xl font-semibold tracking-tight"
                        >
                            Members
                        </h2>
                        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                            {members.map((member) => (
                                <li
                                    key={member.id}
                                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                                >
                                    <span className="min-w-0 font-medium wrap-break-word">
                                        {member.name}
                                    </span>
                                    {member.id === barkada.owner_id && (
                                        <Badge variant="secondary">Owner</Badge>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </div>
        </div>
    );
}

function NewOuting({ barkadaId }: { barkadaId: number }) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button size="lg">
                    <Plus /> New outing
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>New outing</DialogTitle>
                    <DialogDescription>
                        Group the rides your Barkada took for the same trip or
                        event.
                    </DialogDescription>
                </DialogHeader>
                <Form {...storeOuting.form(barkadaId)} className="grid gap-4">
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="outing-name">Outing name</Label>
                                <Input
                                    id="outing-name"
                                    name="name"
                                    placeholder="Dinner in Poblacion"
                                    maxLength={100}
                                    required
                                    aria-invalid={Boolean(errors.name)}
                                    aria-describedby={
                                        errors.name
                                            ? 'outing-name-error'
                                            : undefined
                                    }
                                />
                                <InputError
                                    id="outing-name-error"
                                    message={errors.name}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="outing-date">Date</Label>
                                <Input
                                    id="outing-date"
                                    name="outing_date"
                                    type="date"
                                    defaultValue={manilaToday()}
                                    required
                                    aria-invalid={Boolean(errors.outing_date)}
                                    aria-describedby={
                                        errors.outing_date
                                            ? 'outing-date-error'
                                            : undefined
                                    }
                                />
                                <InputError
                                    id="outing-date-error"
                                    message={errors.outing_date}
                                />
                            </div>
                            <Button type="submit" disabled={processing}>
                                {processing && <Spinner />} Create outing
                            </Button>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

function InviteCode({
    barkadaId,
    code,
    qr,
}: {
    barkadaId: number;
    code: string;
    qr: string;
}) {
    const [copied, copy] = useClipboard();
    const [copyFailed, setCopyFailed] = useState(false);
    const [resetOpen, setResetOpen] = useState(false);

    async function copyCode() {
        setCopyFailed(!(await copy(code)));
    }

    return (
        <section
            aria-labelledby="invite-heading"
            className="rounded-xl border border-border bg-barkada-warm p-4"
        >
            <h2
                id="invite-heading"
                className="flex items-center gap-2 font-semibold"
            >
                <KeyRound
                    className="size-4 text-barkada-income"
                    aria-hidden="true"
                />{' '}
                Invite code
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
                Show the QR code or share the invite code with friends.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <code className="font-mono text-sm font-semibold tracking-wide break-all select-all sm:text-base">
                    {code}
                </code>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void copyCode()}
                >
                    {copied === code ? <Check /> : <Copy />}{' '}
                    {copied === code ? 'Copied' : 'Copy'}
                </Button>
            </div>
            {copyFailed && (
                <p className="mt-2 text-sm text-muted-foreground" role="status">
                    Select the code to copy it manually.
                </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                            <QrCode /> Show QR code
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Barkada invite QR code</DialogTitle>
                            <DialogDescription>
                                Ask a friend to scan this with their phone
                                camera and choose Join Barkada.
                            </DialogDescription>
                        </DialogHeader>
                        <img
                            src={qr}
                            width={256}
                            height={256}
                            alt="QR code for joining this Barkada"
                            className="mx-auto size-64 max-w-full rounded-lg border bg-white object-contain"
                        />
                        <p className="text-center text-sm text-muted-foreground">
                            Invite code{' '}
                            <code className="font-mono text-foreground select-all">
                                {code}
                            </code>
                        </p>
                    </DialogContent>
                </Dialog>
                <Dialog open={resetOpen} onOpenChange={setResetOpen}>
                    <DialogTrigger asChild>
                        <Button variant="link" size="sm" className="p-0">
                            Reset invite code
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Reset invite code?</DialogTitle>
                            <DialogDescription>
                                The old invite code and QR code will stop
                                working. Current members will keep their access.
                            </DialogDescription>
                        </DialogHeader>
                        <Form
                            {...resetInvite.form(barkadaId)}
                            onSuccess={() => setResetOpen(false)}
                        >
                            {({ processing }) => (
                                <Button type="submit" disabled={processing}>
                                    {processing && <Spinner />} Reset code
                                </Button>
                            )}
                        </Form>
                    </DialogContent>
                </Dialog>
            </div>
        </section>
    );
}

ShowBarkada.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};
