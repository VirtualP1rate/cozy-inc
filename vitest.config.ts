import { defineConfig } from "vitest/config";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@cozy/sim": resolve(root, "packages/sim/src/index.ts"),
      "@cozy/shared": resolve(root, "packages/shared/src/index.ts"),
      "@cozy/policies": resolve(root, "packages/policies/src/index.ts"),
    },
  },
  test: {
    include: ["packages/**/test/**/*.test.ts", "apps/**/test/**/*.test.ts"],
    environment: "node",
  },
});
