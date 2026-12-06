import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(rootDir, "client/src"),
      "@shared": path.resolve(rootDir, "shared/src"),
      "@publication": path.resolve(rootDir, "../data-base/scripts/lib/dashboard-publication.mjs"),
    },
  },
  test: {
    environment: "node",
    include: [
      "shared/src/**/*.test.ts",
      "server/src/**/*.test.ts",
      "client/src/**/*.test.ts",
    ],
  },
});
