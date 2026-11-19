import { cn } from '@/lib/utils';

export default function AppLogoIcon({ className }: { className?: string }) {
    return (
        <img
            src="/barkada-ledger-mark.png"
            width={180}
            height={180}
            alt=""
            className={cn('size-8 shrink-0 rounded-lg', className)}
        />
    );
}
