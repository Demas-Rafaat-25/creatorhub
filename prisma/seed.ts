import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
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
      password: "admin123",
      role: "ADMIN" as const,
    },
    {
      email: "editor@creatorhub.dev",
      name: "Editor User",
      password: "editor123",
      role: "EDITOR" as const,
    },
    {
      email: "viewer@creatorhub.dev",
      name: "Viewer User",
      password: "viewer123",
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

  const posts = [
    { slug: "welcome-to-creatorhub", title: "Welcome to CreatorHub", published: true, authorId: admin.id },
    { slug: "editorial-guidelines", title: "Editorial Guidelines", published: true, authorId: editor.id },
    { slug: "caching-in-practice", title: "Caching in Practice", published: true, authorId: editor.id },
    { slug: "draft-roadmap", title: "Draft: Product Roadmap", published: false, authorId: editor.id },
  ];

  for (const p of posts) {
    await db.post.upsert({
      where: { slug: p.slug },
      update: {},
      create: { ...p, content: `${p.title} - seeded content for development.` },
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
