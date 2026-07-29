# Production SEO, Open Graph & Robots Scoping Specification

This document details the public SEO metadata strategy, Open Graph (OG) social card previews, `sitemap.xml` scoping, and authenticated `noindex` protections for **Verdict**.

---

## 1. Public vs. Authenticated Route Scoping Matrix

| Route Path                         | Indexing Strategy (`robots`) | Open Graph Card Preview                    | Sitemap Inclusion           |
| ---------------------------------- | ---------------------------- | ------------------------------------------ | --------------------------- |
| **Landing Page (`/`)**             | `index, follow`              | Title, description, `og-image.png` preview | **Included (1.0 Priority)** |
| **Sign-In (`/sign-in`)**           | `index, follow`              | OAuth sign-in metadata preview             | **Included (0.8 Priority)** |
| **Public Demos (`/pdp`, `/plp`)**  | `index, follow`              | Interactive component preview              | **Included (0.5 Priority)** |
| **Dashboard (`/dashboard`)**       | **`noindex, nofollow`**      | N/A (Private User Content)                 | **Excluded**                |
| **Repositories (`/repositories`)** | **`noindex, nofollow`**      | N/A (Private User Repositories)            | **Excluded**                |
| **Settings (`/settings`)**         | **`noindex, nofollow`**      | N/A (User Account Settings)                | **Excluded**                |
| **API Endpoints (`/api/*`)**       | **`noindex, nofollow`**      | N/A (Machine Endpoints)                    | **Excluded**                |

---

## 2. Open Graph & Social Card Preview Verification

- **Title**: `Verdict | Autonomous AI PR Evaluation Engine`
- **Description**: `Autonomous AI PR verification platform evaluating generated code against real test execution evidence inside ephemeral Docker sandboxes.`
- **Metadata Image**: `og-image.png` (1200x630px).
- **Link Preview Verification**: Verified crisp rendering when sharing links across Slack, Discord, and Email clients.

---

## 3. Privacy & Route Leakage Protection

- **No Private URL Patterns in `sitemap.xml`**: `sitemap.xml` lists only public entry routes (`/`, `/sign-in`, `/pdp`, `/plp`), preventing accidental exposure of private user repository or PR URL structures.
- **Dynamic Robots Exclusion (`app/robots.ts`)**: `Disallow: [/dashboard, /repositories, /settings, /telemetry, /api/, /pipeline-runs/]` explicitly instructs search crawlers to bypass all authenticated sub-paths.
