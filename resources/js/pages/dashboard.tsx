import { Head, Link } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowRight,
    ArrowUpRight,
    CircleCheck,
    UsersRound,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { GroupDialog } from '@/components/barkada/group-dialog';
import { HistoryPager } from '@/components/barkada/history-pager';
import { RideProviderIcon } from '@/components/barkada/ride-provider-icon';
import { RouteIllustration } from '@/components/barkada/route-illustration';
import { ShineBorder } from '@/components/barkada/shine-border';
import { Button } from '@/components/ui/button';
import { formatPeso } from '@/lib/barkada';
import { observeScrollReveals } from '@/lib/observe-scroll-reveals';
import { rideProviderName } from '@/lib/ride-providers';
import { cn } from '@/lib/utils';
import { dashboard, guide } from '@/routes';
import { show as showBarkada } from '@/routes/barkadas';
import { show as showOuting } from '@/routes/barkadas/outings';
import type { Barkada, PageList, RideProvider } from '@/types/barkada';

type Payment = {
    id: number;
    amount_centavos: number;
    is_owed: boolean;
    friend_name: string;
    ride_id: number;
    provider: RideProvider;
    provider_name: string | null;
    outing_id: number;
    outing_name: string;
    barkada_id: number;
    barkada_name: string;
};

type Props = {
    barkadas: Barkada[];
    balances: { you_owe_centavos: number; to_collect_centavos: number };
    collected_payments: { count: number; total_centavos: number };
    payments: PageList<Payment>;
    invite_code: string | null;
};

export default function Dashboard({
    barkadas,
    balances,
    collected_payments,
    payments,
    invite_code,
}: Props) {
    const contentRef = useRef<HTMLDivElement>(null);
    const paymentRows = payments.items;

    useEffect(() => {
        const content = contentRef.current;
        if (content) {
            return observeScrollReveals(content);
        }
    }, [barkadas, paymentRows]);

    return (
        <div
            ref={contentRef}
            className="mx-auto grid w-full max-w-7xl gap-8 p-4 sm:p-7 lg:gap-10 lg:p-9"
        >
            <Head title="Dashboard" />

            <section
                aria-labelledby="dashboard-title"
                className="ride-hero relative isolate grid items-center overflow-hidden rounded-[1.6rem] border border-white/10 text-barkada-on-forest lg:min-h-72 lg:grid-cols-[0.92fr_1.08fr]"
            >
                <div className="ride-hero-intro z-10 grid min-w-0 justify-items-start gap-4 px-5 pt-7 sm:px-8 sm:pt-8 lg:py-8 lg:pl-9">
                    <h1
                        id="dashboard-title"
                        className="text-[clamp(2.25rem,5vw,4.25rem)] leading-[0.98] font-semibold tracking-[-0.065em]"
                    >
                        Ride dashboard
                    </h1>
                    <p className="text-sm text-barkada-hero-muted sm:text-base">
                        Your ride balances across all your Barkadas.
                    </p>
                    <div className="mt-1 flex flex-wrap gap-2">
                        <GroupDialog
                            mode="create"
                            triggerClassName="bg-barkada-hero-action text-barkada-hero-ink hover:bg-barkada-hero-action-hover focus-visible:ring-barkada-hero-action/60"
                        />
                        <GroupDialog
                            key={invite_code ?? 'join'}
                            mode="join"
                            initialInviteCode={invite_code ?? undefined}
                            triggerClassName="border-white/30 bg-white/5 text-barkada-on-forest hover:bg-white/14 hover:text-white focus-visible:ring-white/55"
                        />
                    </div>
                </div>
                <RouteIllustration />
                <ShineBorder />
            </section>

            <section
                className="grid gap-3"
                aria-labelledby="dashboard-balances"
            >
                <h2
                    id="dashboard-balances"
                    className="ride-scroll-reveal text-xl font-semibold tracking-tight"
                >
                    Payment summary
                </h2>
                <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-3">
                    <BalanceCard
                        kind="incoming"
                        value={formatPeso(balances.to_collect_centavos)}
                    />
                    <BalanceCard
                        kind="outgoing"
                        value={formatPeso(balances.you_owe_centavos)}
                    />
                    <BalanceCard
                        kind="collected"
                        value={collected_payments.count.toLocaleString('en-PH')}
                        detail={`${formatPeso(collected_payments.total_centavos)} received`}
                        className="col-span-2 lg:col-span-1"
                    />
                </div>
            </section>

            <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)]">
                <section
                    className="grid min-w-0 gap-3"
                    aria-labelledby="your-barkadas"
                >
                    <h2
                        id="your-barkadas"
                        className="ride-scroll-reveal text-xl font-semibold tracking-tight"
                    >
                        Your Barkadas
                    </h2>
                    {barkadas.length === 0 ? (
                        <div className="ride-scroll-reveal grid justify-items-start gap-3 rounded-2xl border border-dashed border-border bg-barkada-warm/60 p-5">
                            <span className="grid size-9 place-items-center rounded-full bg-accent text-accent-foreground">
                                <UsersRound
                                    aria-hidden="true"
                                    className="size-4"
                                />
                            </span>
                            <p className="text-sm text-muted-foreground">
                                Create a Barkada or join one with a friend’s
                                code.
                            </p>
                            <Button asChild variant="outline" size="sm">
                                <Link href={guide()}>
                                    Take the quick tour <ArrowRight />
                                </Link>
                            </Button>
                        </div>
                    ) : (
                        <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-3 sm:px-4">
                            {barkadas.map((barkada) => (
                                <li
                                    key={barkada.id}
                                    className="ride-scroll-reveal"
                                >
                                    <Link
                                        href={showBarkada(barkada.id)}
                                        className="group -mx-2 flex items-center gap-3 rounded-xl p-2 py-3 hover:bg-accent/65 focus-visible:outline-2 focus-visible:outline-offset-1"
                                    >
                                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                                            <UsersRound
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <span className="min-w-0 grow">
                                            <span className="block font-medium wrap-break-word">
                                                {barkada.name}
                                            </span>
                                            <span className="block text-sm text-muted-foreground">
                                                {barkada.members_count}{' '}
                                                {barkada.members_count === 1
                                                    ? 'member'
                                                    : 'members'}
                                            </span>
                                        </span>
                                        <ArrowRight
                                            className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section
                    className="grid min-w-0 gap-3"
                    aria-labelledby="open-payments"
                >
                    <h2
                        id="open-payments"
                        className="ride-scroll-reveal text-xl font-semibold tracking-tight"
                    >
                        Open payments
                    </h2>
                    {paymentRows.length === 0 ? (
                        <div className="ride-scroll-reveal grid justify-items-start gap-3 rounded-2xl border border-dashed border-border bg-barkada-warm/60 p-5">
                            <span className="grid size-9 place-items-center rounded-full bg-accent text-accent-foreground">
                                <CircleCheck
                                    aria-hidden="true"
                                    className="size-4"
                                />
                            </span>
                            <p className="text-sm text-muted-foreground">
                                {payments.page === 1
                                    ? 'You’re all caught up.'
                                    : 'There are no more payments on this page.'}
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-3 sm:px-4">
                            {paymentRows.map((payment) => (
                                <li
                                    key={payment.id}
                                    className="ride-scroll-reveal"
                                >
                                    <Link
                                        href={
                                            showOuting.url({
                                                barkada: payment.barkada_id,
                                                outing: payment.outing_id,
                                            }) +
                                            '#ride-' +
                                            payment.ride_id
                                        }
                                        className="-mx-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl p-2 py-3 hover:bg-accent/65 focus-visible:outline-2 focus-visible:outline-offset-1"
                                    >
                                        <RideProviderIcon
                                            provider={payment.provider}
                                        />
                                        <span className="min-w-0 grow basis-34">
                                            <span className="block font-medium wrap-break-word">
                                                {payment.is_owed
                                                    ? `${payment.friend_name} owes you`
                                                    : `You owe ${payment.friend_name}`}
                                            </span>
                                            <span className="block text-sm wrap-break-word text-muted-foreground">
                                                {payment.outing_name} ·{' '}
                                                {rideProviderName(
                                                    payment.provider,
                                                    payment.provider_name,
                                                )}{' '}
                                                · {payment.barkada_name}
                                            </span>
                                        </span>
                                        <span
                                            className={cn(
                                                'font-semibold tabular-nums',
                                                payment.is_owed &&
                                                    'text-barkada-income',
                                            )}
                                        >
                                            {formatPeso(
                                                payment.amount_centavos,
                                            )}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                    <HistoryPager
                        page={payments.page}
                        hasMore={payments.has_more}
                        href={(page) => dashboard.url({ query: { page } })}
                    />
                </section>
            </div>
        </div>
    );
}

const balanceCards = {
    incoming: {
        title: 'Others owe you',
        icon: ArrowDownLeft,
        surface: 'bg-accent/70',
        iconTone: 'bg-barkada-forest text-barkada-on-forest',
        valueTone: 'text-barkada-income',
    },
    outgoing: {
        title: 'You owe',
        icon: ArrowUpRight,
        surface: 'bg-barkada-warm',
        iconTone: 'bg-background text-barkada-pending',
        valueTone: '',
    },
    collected: {
        title: 'Payments collected',
        icon: CircleCheck,
        surface: 'bg-card',
        iconTone: 'bg-accent text-accent-foreground',
        valueTone: 'text-barkada-income',
    },
};

function BalanceCard({
    kind,
    value,
    detail,
    className,
}: {
    kind: keyof typeof balanceCards;
    value: string;
    detail?: string;
    className?: string;
}) {
    const {
        title,
        icon: Icon,
        surface,
        iconTone,
        valueTone,
    } = balanceCards[kind];

    return (
        <dl
            className={cn(
                'ride-scroll-reveal grid min-w-0 content-start gap-3 rounded-2xl border border-border p-3.5 sm:gap-4 sm:p-5',
                surface,
                className,
            )}
        >
            <dt className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                <span
                    className={cn(
                        'grid size-7 shrink-0 place-items-center rounded-full sm:size-8',
                        iconTone,
                    )}
                >
                    <Icon aria-hidden="true" className="size-3.5 sm:size-4" />
                </span>
                {title}
            </dt>
            <dd className="min-w-0">
                <span
                    className={cn(
                        'block text-[clamp(1.35rem,4vw,2.6rem)] leading-none font-semibold tracking-[-0.055em] break-all tabular-nums',
                        valueTone,
                    )}
                >
                    {value}
                </span>
                {detail && (
                    <span className="mt-1 block text-sm text-muted-foreground tabular-nums">
                        {detail}
                    </span>
                )}
            </dd>
        </dl>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};
