import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function HistoryPager({
    page,
    hasMore,
    href,
}: {
    page: number;
    hasMore: boolean;
    href: (page: number) => string;
}) {
    if (!hasMore && page === 1) {
        return null;
    }

    return (
        <nav
            aria-label="Pagination"
            className="flex flex-wrap items-center gap-2"
        >
            <Button
                variant="outline"
                size="sm"
                asChild={page > 1}
                disabled={page <= 1}
            >
                {page > 1 ? (
                    <Link href={href(page - 1)}>
                        <ChevronLeft /> Previous
                    </Link>
                ) : (
                    <>
                        <ChevronLeft /> Previous
                    </>
                )}
            </Button>
            <span className="px-2 text-sm text-muted-foreground">
                Page {page}
            </span>
            <Button
                variant="outline"
                size="sm"
                asChild={hasMore}
                disabled={!hasMore}
            >
                {hasMore ? (
                    <Link href={href(page + 1)}>
                        Next <ChevronRight />
                    </Link>
                ) : (
                    <>
                        Next <ChevronRight />
                    </>
                )}
            </Button>
        </nav>
    );
}
