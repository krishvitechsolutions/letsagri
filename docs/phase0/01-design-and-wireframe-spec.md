# Phase 0 Deliverable 1: Website & Mobile Design Spec (Figma Handoff)

> **Note:** Cloud Figma file creation requires your Figma account. This spec + [design-tokens.figma.json](design-tokens.figma.json) provides the exact frame sizes, route map, design tokens, component library, and screen wireframes ready to build/import directly in Figma — and already mirrors the four reference images in `docs/`.

## 1. Frame Standards & Grids

| Surface | Frame Width | Columns | Margin | Gutter | Target Devices |
|---|---|---|---|---|---|
| Public Web Desktop | `1440px` | 12 | `80px` | `24px` | Laptop / Desktop |
| Public Web Mobile | `390px` | 4 | `16px` | `12px` | Modern Smartphones |
| Low-end Android Target | `360px` | 4 | `12px` | `12px` | Affordable Android (`minSdk 24`) |
| Farmer / Business Portal | `1280px` / `390px` | 12 / 4 | `24px` / `16px` | `16px` / `12px` | Responsive Bento |
| Admin Console | `1440px` | 12 | `24px` | `16px` | Desktop Staff Workflows |

## 2. Route & Screen Map

### Web (`letsagri-web`)
| Experience | Route | Reference Image | SEO / Caching |
|---|---|---|---|
| Public Website | `/` | `home_page.jpg` | Indexable, public cache |
| Knowledge & Training | `/knowledge` | — | Indexable, public cache |
| Contact & Enquiry | `/contact` | — | Indexable, dynamic POST |
| Marketplace Discovery | `/marketplace` | `market.jpg` | Public approved listings only (no checkout) |
| Farmer Dashboard | `/dashboard` | `farmer_dashboard.jpg` | `noindex, nofollow`, `no-store` |
| Admin CMS & Audit | `/admin` | — | `noindex, nofollow`, `no-store`, `ROLE_ADMIN` |

### Mobile (`letsagri-mobile`, KMP + Compose Multiplatform)
| Screen | Reference | Key Elements |
|---|---|---|
| Onboarding | `mobile_app.jpg` (left) | Brand mark (CMS-fed), EN/HI toggle, curved botanical hero, `44dp+` primary CTA |
| Home | `mobile_app.jpg` (right) | Rounded forest-green greeting header, lime Crop Scan banner, Articles carousel, Communities preview, Ask Expert card, bottom nav + center Scan FAB |
| Crop Scan Camera | `mobile_app.jpg` (center) | Rounded viewfinder frame, framing tips, translucent result card with confidence %, **mandatory preliminary-observation disclaimer**, Expert Escalation button |

## 3. Core Component Inventory (Figma + Code)
- `PillNavbar` (floating dark capsule nav + white active tab + lime CTA + EN/HI switcher)
- `BrandWordmark` (rendered from CMS `siteConfig.brandName`, never hardcoded)
- `StatusBadge` (`Healthy`, `Needs Attention`, `Action Required`, `Verified`, `Preliminary AI`, `Pending Approval`)
- `BentoCard` (`24px` radius, `1px` soft border, accessible contrast)
- `GaugeRadial` (Health Index arc, tabular numerals)
- `FilterChip` & `CategoryPill` (removable sage/olive filter pills for Marketplace)
- `EnquiryDrawer` / `Modal` (direct buyer–seller enquiry — no cart/payment UI)
- `EmptyState`, `SkeletonCard`, `OfflineBanner`, `ErrorRetryCard` (slow-network UX states)

## 4. Accessibility & Localization Checklist
- Minimum contrast: `4.5:1` for body text, `3:1` for large text/UI controls (WCAG 2.2 AA).
- Touch targets: `>= 44×44px` web mobile, `>= 48×48dp` Android.
- Devanagari text QA: `+20%` vertical line-height headroom (`1.5–1.65`) to prevent Hindi matra clipping.
- Reduced motion: Respect `prefers-reduced-motion` on all transitions.
