import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      "server-only": fileURLToPath(new URL("./vitest.server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    // Tests run with email delivery on, so password sign-in and letters are exercised; off-state tests stub it.
    env: { EMAIL_DELIVERY_ENABLED: "true" },
    // `scripts/tests` holds the tests of the hosted config check, of the assistant's MCP config guard, of the keep-alive and of the backup commands; each sets the node environment itself.
    include: ["src/**/*.test.{ts,tsx}", "scripts/tests/**/*.test.mjs"],
    css: { modules: { classNameStrategy: "non-scoped" } },
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/**/index.ts",
        "src/**/*.types.ts",
        // Route composition and async Server Components: Vitest can't render them,
        // so they are covered by browser QA (web-qa) instead.
        "src/app/**",
      ],
      thresholds: {
        statements: 80,
        lines: 80,
        functions: 80,
      },
    },
  },
});
