import { CarFront, MapPin } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export function RouteIllustration({ className }: { className?: string }) {
    const hostRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const host = hostRef.current;
        const canvas = canvasRef.current;
        if (!host || !canvas) {
            return;
        }

        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let visible = false;
        let loading = false;
        let unavailable = false;
        let active = true;
        let teardown: (() => void) | undefined;

        function update() {
            if (motion.matches) {
                teardown?.();
                teardown = undefined;
                return;
            }

            if (
                !visible ||
                loading ||
                unavailable ||
                teardown ||
                !host ||
                !canvas
            ) {
                return;
            }

            loading = true;
            void import('@/lib/route-illustration-scene')
                .then(({ mountRouteIllustration }) => {
                    if (active && visible && !motion.matches) {
                        teardown = mountRouteIllustration(canvas, host);
                    }
                })
                .catch(() => {
                    unavailable = true;
                })
                .finally(() => {
                    loading = false;
                });
        }

        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
        });
        observer.observe(host);
        motion.addEventListener('change', update);

        return () => {
            active = false;
            observer.disconnect();
            motion.removeEventListener('change', update);
            teardown?.();
        };
    }, []);

    return (
        <div
            ref={hostRef}
            className={cn(
                'route-illustration relative h-47 min-w-0 select-none sm:h-62 lg:h-full',
                className,
            )}
            aria-hidden="true"
        >
            <div className="route-illustration-fallback absolute inset-0">
                <div className="route-illustration-grid" />
                <div className="route-illustration-track">
                    <span className="route-illustration-track-start" />
                    <span className="route-illustration-track-end">
                        <MapPin className="size-6" />
                    </span>
                    <span className="route-illustration-track-car">
                        <CarFront className="size-6" />
                    </span>
                </div>
            </div>
            <canvas
                ref={canvasRef}
                className="route-illustration-canvas absolute inset-0 block size-full"
            />
        </div>
    );
}
