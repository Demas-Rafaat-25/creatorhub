import path from "node:path";
import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    clearMocks: true,
    // Playwright specs live in e2e/ and must only be run by `playwright test`
    exclude: [...configDefaults.exclude, "e2e/**"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
