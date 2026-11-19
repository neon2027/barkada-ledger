import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowLeftRight,
    ArrowRight,
    CalendarDays,
    CircleCheck,
    MapPin,
    ReceiptText,
    UsersRound,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatPeso } from '@/lib/barkada';
import { cn } from '@/lib/utils';
import { dashboard, guide } from '@/routes';

const steps = [
    {
        title: 'Create or join a Barkada',
        icon: UsersRound,
        actions: [
            'From the dashboard, choose New Barkada, enter a group name, then choose Create Barkada.',
            'As the owner, open the group and choose Show QR code or copy the invite code. Resetting the invite replaces both codes.',
            'Scan the QR code with your phone camera or choose Join a Barkada on the dashboard to scan in the app or type the invite code. Choose Join Barkada to confirm.',
        ],
    },
    {
        title: 'Start an outing',
        icon: CalendarDays,
        actions: [
            'Open a Barkada and choose New outing. Give the outing a name and date.',
            'Each booker chooses Add ride for their own car. Two bookers can log separate cars in the same outing, each with its own riders and fare.',
            'Choose an outing from Outing history to see the cars and who rode in each one.',
        ],
    },
    {
        title: 'Log a ride and use the map',
        icon: MapPin,
        actions: [
            'Choose a ride provider or transport type, then enter the pickup and destination. Choose Other to enter a provider name. To use the map, choose Pin on map.',
            'Tap the map to place pickup pin A and destination pin B. Drag to move around and use the zoom buttons for a closer view.',
            'Choose Preview driving route to see the estimated distance and travel time. After saving, anyone in the Barkada can choose View map on the ride.',
            'As the booker, choose Edit ride to correct the provider, locations, or map pins.',
        ],
    },
    {
        title: 'Split the fare',
        icon: ReceiptText,
        actions: [
            'Enter the final fare in pesos. Leave I rode in this car checked if you were a rider, and select the friends who rode with you.',
            'Review the equal split preview before choosing Save ride. The app assigns leftover centavos so the individual shares add up to the total.',
            'The booker’s share counts toward the fare. The other riders’ shares show what each friend owes the booker.',
        ],
    },
    {
        title: 'Record and review payments',
        icon: CircleCheck,
        actions: [
            'After a friend pays you, open the car you booked and choose Mark paid next to their name. Use Undo paid to correct an entry.',
            'On the dashboard, check You owe and Others owe you. Select any open payment to jump to its ride.',
            'Undo any recorded payments before changing a fare or rider list. A split with an offset stays in the trip record, and you can still correct its route details.',
        ],
    },
    {
        title: 'Offset what you owe each other',
        icon: ArrowLeftRight,
        actions: [
            'When two friends owe each other on unpaid rides in the same Barkada, either can open a matching ride and choose Offset balances.',
            'Choose the opposite ride if there are several. Review how much each of you will owe afterward, then apply the offset.',
            'The smaller balance is paid by offset. The larger balance keeps its remaining amount. The booker can mark that remainder paid when they receive it.',
        ],
    },
];

export default function Guide() {
    const { name } = usePage().props;
    const [index, setIndex] = useState(0);
    const heading = useRef<HTMLHeadingElement>(null);
    const moved = useRef(false);
    const step = steps[index];
    const Icon = step.icon;
    const lastStep = index === steps.length - 1;

    useEffect(() => {
        if (moved.current) {
            heading.current?.focus({ preventScroll: true });
        }
    }, [index]);

    function goTo(next: number) {
        moved.current = true;
        setIndex(next);
    }

    return (
        <div className="mx-auto grid w-full max-w-6xl gap-7 p-4 sm:p-8 lg:p-10">
            <Head title="Guide" />
            <div className="grid gap-2">
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                    How to use {name}
                </h1>
                <p className="text-sm text-muted-foreground sm:text-base">
                    Follow the walkthrough or jump to the feature you need.
                </p>
            </div>
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(13rem,1fr)_minmax(0,2.5fr)] lg:gap-7">
                <nav
                    aria-label="Guide topics"
                    className="rounded-xl border border-border bg-card p-2"
                >
                    <ol className="grid grid-cols-2 gap-1 lg:grid-cols-1">
                        {steps.map((item, position) => (
                            <li key={item.title}>
                                <button
                                    type="button"
                                    aria-current={
                                        index === position ? 'step' : undefined
                                    }
                                    onClick={() => goTo(position)}
                                    className={cn(
                                        'flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium outline-ring focus-visible:outline-2 focus-visible:outline-offset-1',
                                        index === position
                                            ? 'bg-accent text-accent-foreground'
                                            : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                                    )}
                                >
                                    <item.icon
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    {item.title}
                                </button>
                            </li>
                        ))}
                    </ol>
                </nav>

                <section
                    aria-labelledby="guide-step"
                    className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card"
                >
                    <div className="grid gap-3 bg-barkada-warm p-4 sm:p-6">
                        <div className="flex items-center gap-2 text-sm text-barkada-income">
                            <Icon className="size-4" aria-hidden="true" />
                            Step {index + 1} of {steps.length}
                        </div>
                        <h2
                            id="guide-step"
                            ref={heading}
                            tabIndex={-1}
                            className="text-2xl font-semibold tracking-tight focus:outline-none"
                        >
                            {step.title}
                        </h2>
                    </div>
                    <div className="grid gap-5 border-t border-dashed border-border p-4 sm:p-6">
                        <ol className="grid list-decimal gap-3 pl-5 text-sm leading-relaxed marker:font-semibold marker:text-barkada-income sm:text-base">
                            {step.actions.map((action) => (
                                <li key={action} className="pl-1">
                                    {action}
                                </li>
                            ))}
                        </ol>
                        {lastStep && <OffsetExample />}
                        <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4">
                            <Button
                                variant="outline"
                                disabled={index === 0}
                                onClick={() => goTo(index - 1)}
                            >
                                <ArrowLeft /> Previous
                            </Button>
                            {lastStep ? (
                                <Button asChild>
                                    <Link href={dashboard()}>
                                        Back to dashboard <ArrowRight />
                                    </Link>
                                </Button>
                            ) : (
                                <Button onClick={() => goTo(index + 1)}>
                                    Next <ArrowRight />
                                </Button>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

function OffsetExample() {
    return (
        <dl className="grid gap-2 rounded-xl bg-barkada-warm p-4 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <dt className="font-medium">You owe your friend</dt>
                <dd className="font-semibold tabular-nums">
                    {formatPeso(35600)} → {formatPeso(18950)}
                </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <dt className="font-medium">Your friend owes you</dt>
                <dd className="font-semibold text-barkada-income tabular-nums">
                    {formatPeso(16650)} → Paid by offset
                </dd>
            </div>
        </dl>
    );
}

Guide.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Guide', href: guide() },
    ],
};
