export function observeScrollReveals(content: HTMLElement) {
    if (CSS.supports('animation-timeline', 'view()')) {
        return;
    }

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const active = new Map<Element, Animation>();
    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (active.has(entry.target)) {
                    active.get(entry.target)?.cancel();
                    active.delete(entry.target);
                }

                if (
                    !entry.isIntersecting ||
                    motion.matches ||
                    entry.target.matches(':focus-within')
                ) {
                    continue;
                }

                const animation = entry.target.animate(
                    [
                        { opacity: 0.72, transform: 'translateY(10px)' },
                        { opacity: 1, transform: 'translateY(0)' },
                    ],
                    { duration: 430, easing: 'ease-out' },
                );
                active.set(entry.target, animation);
                animation.onfinish = () => active.delete(entry.target);
            }
        },
        { threshold: 0.25 },
    );

    function stopAnimations() {
        active.forEach((animation) => animation.cancel());
        active.clear();
    }

    content
        .querySelectorAll('.ride-scroll-reveal')
        .forEach((element) => observer.observe(element));
    motion.addEventListener('change', stopAnimations);

    return () => {
        observer.disconnect();
        motion.removeEventListener('change', stopAnimations);
        stopAnimations();
    };
}
