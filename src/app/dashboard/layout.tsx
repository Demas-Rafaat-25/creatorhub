import Link from "next/link";

const items: { href: string; label: string }[] = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/posts", label: "Posts" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-6">
      <aside className="w-48 shrink-0 border-r border-slate-200 pr-4">
        <nav aria-label="Dashboard">
          <ul className="space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="hover:underline">
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  );
}
