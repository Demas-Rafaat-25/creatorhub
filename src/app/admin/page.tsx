import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";

const roleStyles: Record<string, string> = {
  ADMIN: "bg-red-100 text-red-700",
  EDITOR: "bg-blue-100 text-blue-700",
  VIEWER: "bg-slate-100 text-slate-700",
};

export default function AdminPage() {
  return (
    <section>
      <h1 className="text-3xl font-bold">Admin</h1>
      <p className="mt-2 text-slate-600">All registered system users.</p>

      <div className="mt-6">
        <Suspense fallback={<UsersSkeleton />}>
          <UsersTable />
        </Suspense>
      </div>
    </section>
  );
}

async function UsersTable() {
  // Second layer of defense: proxy.ts already guards this route
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const users = await db.user.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { posts: { where: { published: true } } } },
    },
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-slate-500">
          <tr>
            <th className="py-2 pr-4 font-medium">Name</th>
            <th className="py-2 pr-4 font-medium">Email</th>
            <th className="py-2 pr-4 font-medium">Role</th>
            <th className="py-2 font-medium">Published posts</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b border-slate-100">
              <td className="py-2 pr-4">{u.name ?? "—"}</td>
              <td className="py-2 pr-4">{u.email ?? "—"}</td>
              <td className="py-2 pr-4">
                <span
                  className={`rounded px-2 py-0.5 text-xs font-semibold ${roleStyles[u.role]}`}
                >
                  {u.role}
                </span>
              </td>
              <td className="py-2">{u._count.posts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UsersSkeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-busy="true">
      <div className="h-6 w-full rounded bg-slate-200" />
      <div className="h-6 w-full rounded bg-slate-200" />
      <div className="h-6 w-full rounded bg-slate-200" />
    </div>
  );
}
