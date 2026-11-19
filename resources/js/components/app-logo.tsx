import { usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    const { name } = usePage().props;

    return (
        <>
            <AppLogoIcon />
            <span className="ml-1 truncate text-base font-semibold tracking-tight">
                {name}
            </span>
        </>
    );
}
