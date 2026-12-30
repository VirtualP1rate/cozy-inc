import { defineConfig } from "vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const workspaceRoot = fileURLToPath(new URL("../../", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@cozy/sim": resolve(workspaceRoot, "packages/sim/src/index.ts"),
    },
  },
  server: { port: 5173 },
  build: { outDir: "dist" },
});
