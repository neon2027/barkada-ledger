import {
    BusFront,
    CarFront,
    CarTaxiFront,
    Ship,
    TrainFront,
    Truck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const rideHailing = {
    Grab: { name: 'Grab', icon: '/ride-provider-grab.jpg' },
    GreenGSM: { name: 'Green GSM', icon: '/ride-provider-green-gsm.jpg' },
    inDrive: { name: 'inDrive', icon: '/ride-provider-indrive.jpg' },
    JoyRide: { name: 'JoyRide', icon: '/ride-provider-joyride.jpg' },
    Angkas: { name: 'Angkas', icon: '/ride-provider-angkas.jpg' },
    MoveIt: { name: 'Move It', icon: '/ride-provider-move-it.jpg' },
    Maxim: { name: 'Maxim', icon: '/ride-provider-maxim.jpg' },
    Xpress: { name: 'Xpress', icon: '/ride-provider-xpress.jpg' },
    Lalamove: { name: 'Lalamove Ride', icon: '/ride-provider-lalamove.jpg' },
};

const otherTransport = {
    Taxi: { name: 'Taxi', icon: CarTaxiFront },
    Tricycle: { name: 'Tricycle', icon: CarFront },
    Jeepney: { name: 'Jeepney', icon: BusFront },
    Bus: { name: 'Bus', icon: BusFront },
    Train: { name: 'Train', icon: TrainFront },
    Shuttle: { name: 'Van or shuttle', icon: Truck },
    Ferry: { name: 'Ferry', icon: Ship },
    Other: { name: 'Other', icon: CarFront },
} satisfies Record<string, { name: string; icon: LucideIcon }>;

export const rideProviderDetails = { ...rideHailing, ...otherTransport };

export const rideProviderGroups = [
    { label: 'Ride-hailing apps', options: rideHailing },
    { label: 'Other transport', options: otherTransport },
];

export function rideProviderName(
    provider: keyof typeof rideProviderDetails,
    customName: string | null,
): string {
    return provider === 'Other' && customName
        ? customName
        : rideProviderDetails[provider].name;
}
