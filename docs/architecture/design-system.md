# LetsAgri Design System & Visual Tokens

Derived from the four approved reference screenshots in `docs/` (`home_page.jpg`, `farmer_dashboard.jpg`, `market.jpg`, `mobile_app.jpg`), unified under the **LetsAgri** brand with WCAG 2.2 AA contrast targets and Devanagari/Latin script legibility.

## Color Palette

| Token | Hex | Usage | Source Ref |
|---|---|---|---|
| `--color-brand-forest` | `#1C6B37` | Primary buttons, active states, verified accents, mobile headers | `farmer_dashboard.jpg`, `mobile_app.jpg` |
| `--color-brand-deep` | `#0F2617` | Dark pill navbar, dark secondary CTA, high-contrast footer | `home_page.jpg` |
| `--color-brand-leaf` | `#4C9A2A` | Mobile scan FAB, growth indicators, positive badges | `mobile_app.jpg` |
| `--color-brand-lime` | `#D7F25A` | Hero primary CTA (`Get Started`), mobile scan banner highlight | `home_page.jpg`, `mobile_app.jpg` |
| `--color-brand-sage` | `#9BB672` | Marketplace chips, active filter accents, subtle organic tags | `market.jpg` |
| `--color-brand-sage-soft` | `#EBF2DE` | Marketplace location pill, soft highlight panels | `market.jpg` |
| `--color-canvas` | `#F4F5F2` | App & dashboard neutral canvas | `farmer_dashboard.jpg` |
| `--color-surface` | `#FFFFFF` | Cards, modals, tables, product tiles | All |
| `--color-ink` | `#111813` | Primary body and headings (AA+ contrast) | All |
| `--color-ink-muted` | `#566159` | Secondary labels, captions, empty states | All |
| `--color-status-healthy` | `#1E874B` | Healthy zone / approved / live badge | `farmer_dashboard.jpg` |
| `--color-status-warn` | `#D98A16` | Needs attention / pending review / caution | `farmer_dashboard.jpg` |
| `--color-status-alert` | `#D45526` | Action required / low moisture / flagged report | `farmer_dashboard.jpg` |

## Typography
- **Latin:** `Plus Jakarta Sans` (display/headings) + `Inter` (body/UI)
- **Devanagari (Hindi):** `Noto Sans Devanagari` (fallback paired directly in font stack so Hindi text never breaks layout or vertical rhythm)
- **Tabular Numerals:** `font-variant-numeric: tabular-nums` on prices (`₹`), percentages, gauges, and dashboard KPIs.

## Shape, Spacing & Elevation
- **Radius:** Pills `9999px` (nav bars, filter chips, CTAs), Bento cards `24px`, Product cards `20px`, Form controls `12px`.
- **Touch Targets:** Minimum `44px × 44px` on mobile/farmer portal controls.
- **Motion:** Restrained transitions (`150–280ms ease-out`), strictly respecting `prefers-reduced-motion`.

## Reference Adaptations for v3.0 Compliance
- **Public Hero (`home_page.jpg`):** Brand replaced with **LetsAgri**; fixed typo `"Stroll Now"` → `"Scroll Now"`; stats driven by CMS configuration.
- **Farmer Dashboard (`farmer_dashboard.jpg`):** MVP replaces IoT hardware sliders with saved farm plots, crop-stage calendar reminders, weather snapshot with source/timestamp, and AI/expert insight card.
- **Marketplace (`market.jpg`):** Currency adapted to **INR (`₹`)**; checkout replaced with direct **Send Enquiry** flow and seller verification badges.
- **Mobile App (`mobile_app.jpg`):** Greeting localized EN/HI (`Namaste / नमस्ते`); scan card explicitly displays *"Preliminary AI observation — not a guaranteed diagnosis"* + **Ask an Expert** escalation.
