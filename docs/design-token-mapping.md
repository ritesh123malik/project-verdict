# Design-token mapping

`DESIGN.md` is the canonical design source. Tailwind v4 is configured CSS-first in `app/globals.css`; each `@theme` variable below creates the corresponding Tailwind utility namespace. Default Tailwind color, spacing, typography, radius, shadow, blur, and breakpoint namespaces are reset before these tokens are declared.

## Colors

| DESIGN.md token               | Tailwind variable            | Literal value |
| ----------------------------- | ---------------------------- | ------------- |
| `{colors.ink}`                | `--color-ink`                | `#111111`     |
| `{colors.on-primary}`         | `--color-on-primary`         | `#ffffff`     |
| `{colors.canvas}`             | `--color-canvas`             | `#ffffff`     |
| `{colors.soft-cloud}`         | `--color-soft-cloud`         | `#f5f5f5`     |
| `{colors.hairline}`           | `--color-hairline`           | `#cacacb`     |
| `{colors.hairline-soft}`      | `--color-hairline-soft`      | `#e5e5e5`     |
| `{colors.charcoal}`           | `--color-charcoal`           | `#39393b`     |
| `{colors.ash}`                | `--color-ash`                | `#4b4b4d`     |
| `{colors.mute}`               | `--color-mute`               | `#707072`     |
| `{colors.stone}`              | `--color-stone`              | `#9e9ea0`     |
| `{colors.sale}`               | `--color-sale`               | `#d30005`     |
| `{colors.sale-deep}`          | `--color-sale-deep`          | `#780700`     |
| `{colors.success}`            | `--color-success`            | `#007d48`     |
| `{colors.success-bright}`     | `--color-success-bright`     | `#1eaa52`     |
| `{colors.info}`               | `--color-info`               | `#1151ff`     |
| `{colors.info-deep}`          | `--color-info-deep`          | `#0034e3`     |
| `{colors.accent-pink}`        | `--color-accent-pink`        | `#ed1aa0`     |
| `{colors.accent-pink-soft}`   | `--color-accent-pink-soft`   | `#ffb0dd`     |
| `{colors.accent-purple-soft}` | `--color-accent-purple-soft` | `#beaffd`     |
| `{colors.accent-purple-pale}` | `--color-accent-purple-pale` | `#d6d1ff`     |
| `{colors.accent-teal}`        | `--color-accent-teal`        | `#0a7281`     |
| `{colors.accent-pink-deep}`   | `--color-accent-pink-deep`   | `#4c012d`     |

## Spacing

| DESIGN.md token     | Tailwind variable   | Literal value |
| ------------------- | ------------------- | ------------- |
| `{spacing.xxs}`     | `--spacing-xxs`     | `2px`         |
| `{spacing.xs}`      | `--spacing-xs`      | `4px`         |
| `{spacing.sm}`      | `--spacing-sm`      | `8px`         |
| `{spacing.md}`      | `--spacing-md`      | `12px`        |
| `{spacing.lg}`      | `--spacing-lg`      | `18px`        |
| `{spacing.xl}`      | `--spacing-xl`      | `24px`        |
| `{spacing.xxl}`     | `--spacing-xxl`     | `30px`        |
| `{spacing.section}` | `--spacing-section` | `48px`        |

## Typography

| DESIGN.md token                 | Tailwind variable(s)      | Literal value(s)                                                    |
| ------------------------------- | ------------------------- | ------------------------------------------------------------------- |
| Nike Futura ND                  | `--font-display-campaign` | `Nike Futura ND`, `Helvetica Now Text Medium`, `Helvetica`, `Arial` |
| Helvetica Now Display Medium    | `--font-heading`          | `Helvetica Now Display Medium`                                      |
| Helvetica Now Text Medium       | `--font-ui`               | `Helvetica Now Text Medium`                                         |
| Helvetica Now Text              | `--font-body`             | `Helvetica Now Text`                                                |
| Neue Frutiger Arabic            | `--font-arabic`           | `Neue Frutiger Arabic`                                              |
| Helvetica Neue 9px              | `--font-legal`            | `Helvetica Neue`; size is `{typography.utility-xs}`                 |
| `{typography.display-campaign}` | `--text-display-campaign` | `96px / 0.9 / 500`                                                  |
| `{typography.heading-xl}`       | `--text-heading-xl`       | `32px / 1.2 / 500`                                                  |
| `{typography.heading-lg}`       | `--text-heading-lg`       | `24px / 1.2 / 500`                                                  |
| `{typography.heading-md}`       | `--text-heading-md`       | `16px / 1.75 / 500`                                                 |
| `{typography.body-md}`          | `--text-body-md`          | `16px / 1.5 / 400`                                                  |
| `{typography.body-strong}`      | `--text-body-strong`      | `16px / 1.5 / 500`                                                  |
| `{typography.button-lg}`        | `--text-button-lg`        | `24px / 1.2 / 500`                                                  |
| `{typography.button-md}`        | `--text-button-md`        | `16px / 1.5 / 500`                                                  |
| `{typography.button-sm}`        | `--text-button-sm`        | `14px / 1.5 / 500`                                                  |
| `{typography.link-md}`          | `--text-link-md`          | `16px / 1.75 / 500`                                                 |
| `{typography.caption-md}`       | `--text-caption-md`       | `14px / 1.5 / 500`                                                  |
| `{typography.caption-sm}`       | `--text-caption-sm`       | `12px / 1.5 / 500`                                                  |
| `{typography.utility-xs}`       | `--text-utility-xs`       | `9px / 1.75 / 500`                                                  |

`--font-weight-normal` (`400`) and `--font-weight-medium` (`500`) are the only configured font-weight utilities. The line-height values are attached to each `--text-*` token exactly as defined in DESIGN.md.

## Border radius

| DESIGN.md token  | Tailwind variable | Literal value |
| ---------------- | ----------------- | ------------- |
| `{rounded.none}` | `--radius-none`   | `0px`         |
| `{rounded.sm}`   | `--radius-sm`     | `18px`        |
| `{rounded.md}`   | `--radius-md`     | `24px`        |
| `{rounded.lg}`   | `--radius-lg`     | `30px`        |
| `{rounded.full}` | `--radius-full`   | `9999px`      |

## Intentional omissions and contrast note

No gradient, shadow, inset-shadow, blur, backdrop-blur, or default breakpoint utilities are configured. `DESIGN.md` bans decorative gradients and drop shadows; its only documented inset hairline is a component-specific treatment and is not exposed as a generic shadow utility. Breakpoint ranges in DESIGN.md overlap or use upper bounds, so no one-way Tailwind breakpoint utility can be added without interpretation.

DESIGN.md specifies semantic usage for each color but does not state numeric WCAG contrast ratios for all text/background pairings. This is a documented gap: future component work must test the selected pairing instead of assuming every listed color is text-safe. In particular, category accent colors are explicitly restricted to swatches, tile fills, and editorial use rather than primary text or chrome.
