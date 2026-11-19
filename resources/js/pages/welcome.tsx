import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowRight,
    Check,
    CircleCheck,
    MapPin,
    ReceiptText,
    Route,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import AppLogo from '@/components/app-logo';
import { RouteIllustration } from '@/components/barkada/route-illustration';
import { ShineBorder } from '@/components/barkada/shine-border';
import { Button } from '@/components/ui/button';
import { formatPeso } from '@/lib/barkada';
import { observeScrollReveals } from '@/lib/observe-scroll-reveals';
import { cn } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';

const steps = [
    {
        icon: Route,
        title: 'Log the ride',
        description:
            'Pin your pickup and destination, then choose who rode together.',
    },
    {
        icon: ReceiptText,
        title: 'Split the fare',
        description:
            'Enter the total and get an equal share for every rider, down to the centavo.',
    },
    {
        icon: CircleCheck,
        title: 'Track repayments',
        description: 'The booker marks each rider paid as the money comes in.',
    },
];

const exampleShares = [
    {
        name: 'Ana',
        status: 'Booker',
        amount: 16667,
        tone: 'text-muted-foreground',
    },
    { name: 'Bea', status: 'Paid', amount: 16667, tone: 'text-barkada-income' },
    {
        name: 'Javi',
        status: 'Unpaid',
        amount: 16666,
        tone: 'text-barkada-pending',
    },
];

export default function Welcome() {
    const { auth } = usePage().props;
    const content = useRef<HTMLElement>(null);

    useEffect(() => {
        if (content.current) {
            return observeScrollReveals(content.current);
        }
    }, []);

    return (
        <div className="min-h-svh bg-barkada-warm">
            <Head title="Split rides with friends" />
            <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8">
                <div className="flex items-center gap-2">
                    <AppLogo />
                </div>
                <nav aria-label="Account">
                    {auth.user ? (
                        <Button variant="outline" asChild>
                            <Link href={dashboard()}>Dashboard</Link>
                        </Button>
                    ) : (
                        <Button variant="outline" asChild>
                            <Link href={login()}>Log in</Link>
                        </Button>
                    )}
                </nav>
            </header>

            <main
                ref={content}
                className="mx-auto grid max-w-7xl gap-13 px-5 pt-2 pb-13 sm:gap-18 sm:px-8 sm:pb-18"
            >
                <section
                    aria-labelledby="welcome-heading"
                    className="ride-hero relative isolate grid items-center overflow-hidden rounded-[1.75rem] border border-white/10 text-barkada-on-forest md:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]"
                >
                    <div className="ride-hero-intro z-10 grid min-w-0 justify-items-start gap-5 px-5 pt-9 sm:px-9 sm:pt-12 md:py-11 lg:pl-12">
                        <h1
                            id="welcome-heading"
                            className="text-[clamp(2.5rem,5.75vw,5.4rem)] leading-[0.98] font-semibold tracking-[-0.065em]"
                        >
                            Share the ride.
                            <br />
                            <span className="text-barkada-hero-action">
                                Split the fare.
                            </span>
                        </h1>
                        <p className="max-w-sm text-base leading-relaxed text-barkada-hero-muted sm:text-lg">
                            See who rode together, what each friend owes, and
                            who’s already paid the booker.
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                            <Button
                                asChild
                                size="lg"
                                className="bg-barkada-hero-action text-barkada-hero-ink hover:bg-barkada-hero-action-hover focus-visible:ring-barkada-hero-action/60"
                            >
                                {auth.user ? (
                                    <Link href={dashboard()}>
                                        Open dashboard{' '}
                                        <ArrowRight aria-hidden="true" />
                                    </Link>
                                ) : (
                                    <Link href={register()}>
                                        Create an account{' '}
                                        <ArrowRight aria-hidden="true" />
                                    </Link>
                                )}
                            </Button>
                            <a
                                href="#example-split"
                                className="inline-flex min-h-10 items-center gap-2 rounded-sm px-1 text-sm font-medium text-barkada-on-forest underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                            >
                                See an example{' '}
                                <ArrowDown
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </a>
                        </div>
                    </div>
                    <RouteIllustration className="h-55 sm:h-72 md:h-full md:min-h-85 lg:h-108 lg:min-h-0" />
                    <ShineBorder />
                </section>

                <section
                    id="example-split"
                    aria-labelledby="split-heading"
                    className="grid scroll-mt-7 items-start gap-8 px-1 sm:px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.88fr)] lg:gap-15 lg:px-7"
                >
                    <div className="grid gap-5 sm:gap-6">
                        <h2
                            id="split-heading"
                            className="ride-scroll-reveal text-3xl leading-tight font-semibold tracking-[-0.05em] sm:text-4xl"
                        >
                            How a fare split works
                        </h2>
                        <ol className="grid gap-4 sm:gap-5">
                            {steps.map(({ icon: Icon, title, description }) => (
                                <li
                                    key={title}
                                    className="ride-scroll-reveal flex items-start gap-3 sm:gap-4"
                                >
                                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                                        <Icon
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <div className="min-w-0">
                                        <h3 className="font-semibold">
                                            {title}
                                        </h3>
                                        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                                            {description}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                    <ExampleFare />
                </section>
            </main>
        </div>
    );
}

function ExampleFare() {
    return (
        <article
            aria-labelledby="example-ride"
            className="ride-scroll-reveal overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm"
        >
            <div className="grid gap-2 p-5 sm:p-6">
                <p className="text-sm font-medium text-barkada-income">
                    Example ride · Grab
                </p>
                <h3
                    id="example-ride"
                    className="text-2xl font-semibold tracking-tight"
                >
                    Dinner in Poblacion
                </h3>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="size-4 shrink-0" aria-hidden="true" />{' '}
                    Glorietta to Poblacion
                </p>
            </div>
            <dl className="grid gap-1 border-t border-dashed border-border p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-3 pb-2 font-semibold">
                    <dt>Total fare</dt>
                    <dd className="tabular-nums">{formatPeso(50000)}</dd>
                </div>
                {exampleShares.map(({ name, status, amount, tone }) => (
                    <div
                        key={name}
                        className="flex items-baseline justify-between gap-3 border-t border-border py-2 text-sm last:pb-0"
                    >
                        <dt className="flex flex-wrap items-center gap-x-2">
                            {name}
                            <span
                                className={cn(
                                    'inline-flex items-center gap-1 text-xs',
                                    tone,
                                )}
                            >
                                {status === 'Paid' && (
                                    <Check
                                        className="size-3"
                                        aria-hidden="true"
                                    />
                                )}
                                {status}
                            </span>
                        </dt>
                        <dd className="shrink-0 font-medium tabular-nums">
                            {formatPeso(amount)}
                        </dd>
                    </div>
                ))}
            </dl>
        </article>
    );
}
