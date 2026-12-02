# GUIFA Admin · Master Design System

Version 1.0 · 2026-12-02

This is the source of truth for the Next.js + Refine admin UI. The complete page and interaction specification is in `design/ADMIN-UI-UX.md`. The standalone review prototype is `design/guifa-admin.html`.

## Intent

An orderly automotive export workspace: deep pine navigation, warm white surfaces, restrained lime emphasis, readable operational data, and task-oriented forms. Default admin language: Simplified Chinese. No full dark theme in v1.

## Tokens

| Role | Value |
| --- | --- |
| Canvas / surface | `#F5F6F2` / `#FFFFFF` |
| Main / secondary text | `#1E2E27` / `#66736D` |
| Navigation / deeper surface | `#183D32` / `#143429` |
| Primary / hover | `#286247` / `#1F5039` |
| Selected navigation | `#D9EDB0` foreground `#23432E` |
| Border | `#E4E8E1` |
| Success | foreground `#37603D`, background `#EAF3E7` |
| Warning | foreground `#8C601C`, background `#FAF2DF` |
| Info | foreground `#3C5D86`, background `#EEF3F9` |
| Danger | foreground `#B33E35`, background `#FCEFEB` |
| Focus outline | `#88A850`, 3px, 3px offset |
| Spacing | 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 |
| Radius | control 7–8px, card 12px, dialog 14px |
| Typography | Inter / Segoe UI + PingFang SC / Microsoft YaHei / system sans |
| Type scale | title 28px, section 17px, body 14px, dense data 12–13px |
| Sidebar / topbar | 228px / 72px desktop |
| Gutters | 36px desktop, 24px tablet, 16px phone |
| Control height | 40px pointer desktop; 44px+ phone and touch |
| Motion | 150–250ms, opacity/transform, reduced-motion override |

## Components and behaviors

- One primary task per screen. Save and delete are spatially separated.
- Semantic SVG outline icons; no structural emoji. All icon-only controls have names.
- Short CRUD forms use a right drawer; the vehicle editor is a full page with grouped fields and publishing sidebar.
- Lists restore filter, pagination and scroll context. Main navigation is URL-addressable.
- Form labels remain visible. Validation explains what failed and how to fix it; failed saves retain input.
- Modals contain a clear dismiss path; unsaved changes require explicit discard. Focus returns to the trigger.
- Type deletion checks references and offers a migration flow. Default-contact removal explicitly chooses a replacement or closes the channel.
- State tags contain text as well as color. Empty, loading, failure, forbidden and expired-session states have recovery actions.
- Public preview contains only public data. UI visibility is not authorization.

## Responsive constraints

- Desktop: full sidebar, contextual two-column layouts, complete data tables.
- Tablet: reduce density, collapse vehicle editor to one column.
- Phone: off-canvas navigation, stacked cards, 16px input text, 44px touch targets, reduced list columns, full detail access.
- No viewport-wide horizontal scrolling. Data grids may have contained overflow when necessary.
- Support browser zoom, text enlargement and reduced motion. Keep fixed actions clear of safe areas.

## Scope of prototype

The HTML prototype is an offline design artifact. It does not install Refine, connect Supabase, authenticate administrators or send external messages. Detailed production-only acceptance states and page overrides are recorded in the complete UI/UX specification.
