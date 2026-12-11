import Link from "next/link";

const items: { href: string; label: string }[] = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/posts", label: "Posts" },
  { href: "/admin", label: "Admin" },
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
          {/* Plain anchor: this is an Auth.js route, not a Next.js page */}
          <a
            href="/api/auth/signout"
            className="mt-6 block text-sm text-slate-500 hover:underline"
          >
            Sign out
          </a>
        </nav>
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  );
}
