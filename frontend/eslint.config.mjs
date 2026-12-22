import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

// Rules added by eslint-plugin-react-hooks v7 (via eslint-config-next 16).
// Existing code predates them, so they warn until it is migrated.
const newReactHooksRules = Object.fromEntries(
  nextVitals
    .flatMap((config) => Object.keys(config.rules ?? {}))
    .filter(
      (rule) =>
        rule.startsWith("react-hooks/") &&
        rule !== "react-hooks/rules-of-hooks" &&
        rule !== "react-hooks/exhaustive-deps",
    )
    .map((rule) => [rule, "warn"]),
);

export default defineConfig([
  globalIgnores(["node_modules/", ".next/", "**/*.d.ts"]),
  ...nextVitals,
  ...nextTypescript,
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx}"],
    rules: {
      ...newReactHooksRules,
      // Flags /blog/, which nginx serves outside Next.js, so <Link> would break it.
      "@next/next/no-html-link-for-pages": "warn",
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          vars: "all",
          args: "after-used",
          ignoreRestSiblings: false,
          varsIgnorePattern: "^_",
          argsIgnorePattern: "^_",
        },
      ],
      "no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
]);
