import path from "node:path";

import { defineConfig } from "vitest/config";

// One unit run for the whole workspace, in Node. A component test that clicks opts into jsdom
// with `// @vitest-environment jsdom` at its top.
export default defineConfig({
  resolve: {
    alias: [{ find: /^@\//, replacement: `${path.resolve(import.meta.dirname, "apps/web/src")}/` }],
  },
  test: {
    environment: "node",
    // Two of the six database test files boot PGlite (a WASM Postgres) per test; a busy machine
    // passed 15 s.
    testTimeout: 30_000,
    include: [
      "scripts/**/*.test.ts",
      "packages/*/src/**/*.test.ts",
      "apps/*/src/**/*.test.{ts,tsx}",
      "evals/**/*.test.ts",
    ],
    exclude: ["**/node_modules/**", "**/.next/**"],
  },
});
