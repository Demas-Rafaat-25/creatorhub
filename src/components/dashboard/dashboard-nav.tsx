"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export type DashboardNavItem = {
  label: string;
  href: string;
  active: boolean;
};

export function DashboardNav({ items }: { items: DashboardNavItem[] }) {
  const router = useRouter();
  const finishTransition = useRef<(() => void) | null>(null);

  const activeHref = items.find((i) => i.active)?.href;

  // The new tab is rendered: tell the browser the DOM is ready so it can
  // animate from the old snapshot to the new one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the effect must re-run when the active tab changes, even though it does not read it
  useEffect(() => {
    finishTransition.current?.();
    finishTransition.current = null;
  }, [activeHref]);

  const handleNavigate = (href: string) => {
    const navigate = () => startTransition(() => router.push(href));

    if (typeof document !== "undefined" && document.startViewTransition) {
      document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            finishTransition.current = resolve;
            navigate();
            // Safety net: never leave the page frozen if navigation stalls
            setTimeout(resolve, 1500);
          }),
      );
    } else {
      navigate();
    }
  };

  return (
    <nav aria-label="Dashboard sections" className="flex gap-4 border-b pb-2">
      {items.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          onClick={(e) => {
            // Let the browser handle new-tab / modified clicks natively
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
              return;
            }
            e.preventDefault();
            handleNavigate(item.href);
          }}
          className={cn(
            "-mb-[9px] border-b-2 px-1 pb-2 text-sm font-medium transition-colors",
            item.active
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
