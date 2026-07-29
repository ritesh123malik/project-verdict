import js from "@eslint/js";
import ts from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import jsxA11y from "eslint-plugin-jsx-a11y";
import unicorn from "eslint-plugin-unicorn";
import importPlugin from "eslint-plugin-import";
import globals from "globals";
import eslintConfigPrettier from "eslint-config-prettier";

export default [
  // Ignore directories that should not be linted
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "dist/**",
      "docker/**",
      "components.json",
      "next-env.d.ts",
    ],
  },
  // Base configuration for all JS and TS files
  {
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx}"],
    plugins: {
      "@typescript-eslint": ts,
      react,
      "react-hooks": reactHooks,
      "jsx-a11y": jsxA11y,
      unicorn,
      import: importPlugin,
    },
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        ...globals.browser,
        ...globals.node,
        React: "readonly",
      },
    },
    settings: {
      react: {
        version: "detect",
      },
    },
    rules: {
      // Core recommended rules
      ...js.configs.recommended.rules,
      ...ts.configs.recommended.rules,
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.recommended.rules,

      // --- Mechanically Enforced Project Standards ---

      // 1. Naming Conventions (camelCase, PascalCase, kebab-case)
      "unicorn/filename-case": [
        "error",
        {
          case: "kebabCase",
          ignore: ["^eslint.config.mjs$", "^next-env.d.ts$"],
        },
      ],
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "variable",
          format: ["camelCase", "UPPER_CASE", "PascalCase"],
        },
        {
          selector: "parameter",
          format: ["camelCase"],
          leadingUnderscore: "allow",
        },
        {
          selector: "typeLike",
          format: ["PascalCase"],
        },
        {
          selector: "property",
          format: null,
          custom: {
            regex: "^.*$",
            match: true,
          },
        },
        {
          selector: "function",
          format: ["camelCase", "PascalCase"],
        },
      ],

      // 2. Types and interfaces (No 'any')
      "@typescript-eslint/no-explicit-any": "error",

      // 3. Imports and exports (No default exports unless necessary)
      "import/no-default-export": "error",
      "import/order": [
        "error",
        {
          groups: ["builtin", "external", "internal", ["parent", "sibling"]],
          "newlines-between": "always",
        },
      ],

      // 4. Asynchronous code
      // "@typescript-eslint/no-floating-promises": "error", // Requires type info, disabled here to keep lint fast, but enforced by tsc

      // 5. Environment configuration (No direct process.env usage)
      "no-process-env": "error",

      // React / Next.js overrides
      "react/react-in-jsx-scope": "off", // Next.js handles React in scope
      "react/prop-types": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  // Overrides for files that require default exports by Next.js or config
  {
    files: [
      "app/**/page.tsx",
      "app/**/layout.tsx",
      "app/**/route.ts",
      "app/**/default.tsx",
      "app/**/loading.tsx",
      "app/**/error.tsx",
      "app/**/not-found.tsx",
      "app/**/global-error.tsx",
      "src/middleware.ts",
      "next.config.*",
      "postcss.config.*",
      "tailwind.config.*",
      "eslint.config.*",
    ],
    rules: {
      "import/no-default-export": "off",
      "import/prefer-default-export": "off",
      "no-process-env": "off", // Allowed in top-level config files
    },
  },
  // Environment override for env.ts itself
  {
    files: ["src/lib/env.ts"],
    rules: {
      "no-process-env": "off",
    },
  },
  // Prettier config to disable formatting rules (must be last)
  eslintConfigPrettier,
];
