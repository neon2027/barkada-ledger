const pesos = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
});

const calendarDate = new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
});

export function formatPeso(centavos: number): string {
    return pesos.format(centavos / 100);
}

export function formatOutingDate(date: string): string {
    return calendarDate.format(new Date(date + 'T00:00:00Z'));
}

export function formatPaymentDate(date: string): string {
    return new Intl.DateTimeFormat('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'Asia/Manila',
    }).format(new Date(date));
}

const manilaClock = new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Manila',
});

export function formatRideTime(date: string): string {
    return manilaClock.format(new Date(date));
}

export function manilaToday(): string {
    return new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Manila',
    }).format(new Date());
}
