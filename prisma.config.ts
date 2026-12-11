import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Prisma CLI only reads .env by default; this project keeps secrets in .env.local
config({ path: ".env.local" });
config();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
