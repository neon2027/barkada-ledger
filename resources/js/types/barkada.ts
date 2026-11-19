export type Member = { id: number; name: string };

export type Barkada = {
    id: number;
    name: string;
    owner_id: number;
    members_count: number;
};

export type Outing = { id: number; name: string; date: string };

export type RideProvider = keyof typeof rideProviderDetails;

export type RideShare = {
    id: number;
    rider: Member | null;
    amount_centavos: number;
    is_booker_share: boolean;
    paid_at: string | null;
    offset_centavos: number;
    outstanding_centavos: number;
    can_record_payment: boolean;
};

export type OffsetCandidate = {
    id: number;
    rider_id: number;
    booker_id: number;
    outing_name: string;
    outing_date: string;
    pickup: string;
    destination: string;
    outstanding_centavos: number;
};

export type Ride = {
    id: number;
    provider: RideProvider;
    provider_name: string | null;
    ride_at: string | null;
    pickup: string;
    destination: string;
    fare_centavos: number;
    route_map: RideMapData | null;
    booker: Member | null;
    can_manage: boolean;
    can_change_split: boolean;
    shares: RideShare[];
};

export type PageList<T> = { items: T[]; page: number; has_more: boolean };

export type MapPoint = { lat: number; lng: number };
export type RidePins = { pickup: MapPoint; destination: MapPoint };
export type DrivingRoute = {
    distance_m: number;
    duration_s: number;
    path: [number, number][];
};
export type RideMapData = RidePins & { route: DrivingRoute | null };
import type { rideProviderDetails } from '@/lib/ride-providers';
