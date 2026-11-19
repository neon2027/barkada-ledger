import { rideProviderDetails } from '@/lib/ride-providers';
import { cn } from '@/lib/utils';
import type { RideProvider } from '@/types/barkada';

export function RideProviderIcon({
    provider,
    className,
}: {
    provider: RideProvider;
    className?: string;
}) {
    const Icon = rideProviderDetails[provider].icon;

    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid size-8 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-accent text-accent-foreground',
                className,
            )}
        >
            {typeof Icon === 'string' ? (
                <img
                    src={Icon}
                    alt=""
                    width={100}
                    height={100}
                    className="size-full object-contain"
                />
            ) : (
                <Icon className="size-[55%]" />
            )}
        </span>
    );
}
