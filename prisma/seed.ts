import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";
import { hashPassword } from "../src/lib/password";

config({ path: ".env.local" });
config();

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const users = [
    {
      email: "admin@creatorhub.dev",
      name: "Admin User",
      password: process.env.SEED_ADMIN_PASSWORD || "admin123",
      role: "ADMIN" as const,
    },
    {
      email: "editor@creatorhub.dev",
      name: "Editor User",
      password: process.env.SEED_EDITOR_PASSWORD || "editor123",
      role: "EDITOR" as const,
    },
    {
      email: "viewer@creatorhub.dev",
      name: "Viewer User",
      password: process.env.SEED_VIEWER_PASSWORD || "viewer123",
      role: "VIEWER" as const,
    },
  ];

  for (const u of users) {
    const passwordHash = await hashPassword(u.password);
    await db.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, passwordHash },
      create: { email: u.email, name: u.name, role: u.role, passwordHash },
    });
  }

  const admin = await db.user.findUniqueOrThrow({
    where: { email: "admin@creatorhub.dev" },
  });
  const editor = await db.user.findUniqueOrThrow({
    where: { email: "editor@creatorhub.dev" },
  });

  const baseDate = new Date("2026-11-30T09:00:00Z").getTime();
  const topics: { title: string; tags: string[]; published: boolean; by: "admin" | "editor" }[] = [
    { title: "Welcome to CreatorHub", tags: ["platform"], published: true, by: "admin" },
    { title: "Editorial Guidelines", tags: ["writing"], published: true, by: "editor" },
    { title: "Caching in Practice", tags: ["nextjs", "caching"], published: true, by: "editor" },
    { title: "Draft: Product Roadmap", tags: ["planning"], published: false, by: "editor" },
    {
      title: "React Server Components Explained",
      tags: ["react", "nextjs"],
      published: true,
      by: "editor",
    },
    {
      title: "React 19 Actions and Forms",
      tags: ["react", "nextjs", "forms"],
      published: true,
      by: "editor",
    },
    {
      title: "Optimistic UI With useOptimistic",
      tags: ["react", "forms"],
      published: true,
      by: "admin",
    },
    { title: "React Hooks Cheat Sheet", tags: ["react"], published: true, by: "editor" },
    { title: "Streaming With Suspense", tags: ["react", "nextjs"], published: true, by: "editor" },
    {
      title: "Preserving State With Activity",
      tags: ["react", "ui"],
      published: true,
      by: "admin",
    },
    {
      title: "React Testing Library Basics",
      tags: ["react", "testing"],
      published: false,
      by: "editor",
    },
    {
      title: "Next.js 16 Cache Components Guide",
      tags: ["nextjs", "caching"],
      published: true,
      by: "admin",
    },
    {
      title: "Proxy and Route Protection",
      tags: ["nextjs", "security"],
      published: true,
      by: "admin",
    },
    {
      title: "Server Actions Done Right",
      tags: ["nextjs", "react", "forms"],
      published: true,
      by: "editor",
    },
    {
      title: "View Transitions in the App Router",
      tags: ["nextjs", "react", "ui"],
      published: true,
      by: "editor",
    },
    {
      title: "Prisma Migrations Without Fear",
      tags: ["prisma", "postgresql"],
      published: true,
      by: "admin",
    },
    { title: "PostgreSQL Indexing Basics", tags: ["postgresql"], published: true, by: "admin" },
    {
      title: "Pagination With skip and take",
      tags: ["prisma", "nextjs"],
      published: true,
      by: "editor",
    },
    { title: "Tailwind v4 Design Tokens", tags: ["tailwind", "ui"], published: true, by: "editor" },
    {
      title: "Building a Brand Palette With oklch",
      tags: ["tailwind", "design"],
      published: true,
      by: "admin",
    },
    {
      title: "shadcn/ui Components in Practice",
      tags: ["ui", "react", "tailwind"],
      published: true,
      by: "editor",
    },
    {
      title: "Accessible Dialogs and Modals",
      tags: ["ui", "accessibility", "react"],
      published: false,
      by: "editor",
    },
    {
      title: "TypeScript Generics in Practice",
      tags: ["typescript"],
      published: true,
      by: "admin",
    },
    {
      title: "Zod Validation Patterns",
      tags: ["typescript", "forms"],
      published: true,
      by: "editor",
    },
    {
      title: "Auth.js v5 Credentials Flow",
      tags: ["auth", "nextjs"],
      published: true,
      by: "admin",
    },
    {
      title: "Role Based Access Control Explained",
      tags: ["auth", "security"],
      published: true,
      by: "admin",
    },
    {
      title: "URL State With nuqs",
      tags: ["nextjs", "react", "ui"],
      published: true,
      by: "editor",
    },
    { title: "Zustand Store Recipes", tags: ["react", "state"], published: true, by: "editor" },
    {
      title: "Shareable Filters and Bookmarkable Views",
      tags: ["ux", "nextjs"],
      published: true,
      by: "editor",
    },
    { title: "Draft: Performance Budget", tags: ["performance"], published: false, by: "admin" },
  ];

  const slugify = (t: string) =>
    t
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  // Slugs used by the Lab 4 seed must stay identical so re-seeding never duplicates them
  const legacySlugs: Record<string, string> = { "Draft: Product Roadmap": "draft-roadmap" };

  const posts = topics.map((t, i) => ({
    slug: legacySlugs[t.title] ?? slugify(t.title),
    title: t.title,
    published: t.published,
    authorId: t.by === "admin" ? admin.id : editor.id,
    createdAt: new Date(baseDate - i * 24 * 60 * 60 * 1000),
    content: `${t.title}. Topics: ${t.tags.join(", ")}. Seeded content for development.`,
  }));

  for (const p of posts) {
    await db.post.upsert({
      where: { slug: p.slug },
      // keep the demo ordering deterministic even for rows created by older seeds
      update: { createdAt: p.createdAt },
      create: p,
    });
  }

  console.log(`Seeded ${users.length} users and ${posts.length} posts.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
