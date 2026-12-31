# ADR-002: Next.js 16 App Router Web Architecture

- **Status:** Accepted
- **Date:** 2026-12-31

## Context
LetsAgri needs three connected web experiences with shared branding and components:
1. Public website (`www.letsagri.com`) — SEO-critical, fast on low-end Android & slow networks.
2. Farmer & Business portal (`app.letsagri.com`) — interactive, mobile-first, authenticated, private.
3. Admin console (`admin.letsagri.com`) — dense management tables, CMS editing, moderation queues, audit views.

## Decision
Use a single **Next.js 16 (App Router) + React + TypeScript** codebase (`letsagri-web`) with:
- **Tailwind CSS v4** + design tokens extracted from the approved UI references.
- **Public-only PWA:** Service worker caches only approved static public assets and public marketing/knowledge shells; never caches authenticated APIs, portal data, or crop-scan images.
- **EN/HI Internationalization:** Translation key dictionary with runtime language switcher and fallback support; designed for staged regional Indian scripts (Devanagari, Gurmukhi, Gujarati, Tamil, Telugu, etc.).
- **Strict SEO / Robots Separation:** Public pages emit rich metadata, sitemap, and `hreflang`; `/dashboard`, `/admin`, and private API responses send `noindex, nofollow` and `Cache-Control: no-store`.
- **Thin BFF Layer:** Next.js route handlers can proxy/adapt session cookies for web security, while all domain rules and authorization stay in Spring Boot.

## Consequences
- One design system and shared TypeScript contract (`OpenAPI v1`) across all three web surfaces.
- Can be deployed as a single Cloud Run container initially and split by hostname/routing when team size warrants.
