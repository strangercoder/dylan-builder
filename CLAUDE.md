# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Dev server:** `npm run dev` (Vite)
- **Build:** `npm run build` (runs `tsc -b && vite build`)
- **Lint:** `npm run lint` (ESLint — no config file yet, uses defaults)
- **No test framework is configured.**

## What This Is

A browser-based wizard that generates downloadable "sorter" sites — merge-sort ranking tools (e.g., "rank your favorite albums"). The builder produces a self-contained zip of static HTML/CSS/JS.

There are two distinct parts:
1. **The Builder** (`src/`) — React SPA wizard where users configure items, filters, theme, then export
2. **The Sorter Template** (`sorter-template/`) — Vanilla HTML/CSS/JS files that get assembled into the zip output. These are imported as raw strings via Vite's `?raw` suffix in `generateZip.ts`

## Architecture

**State:** Single Zustand store (`useProjectStore.ts`) holds all project data. Persisted to IndexedDB via `idb-keyval` with 300ms debounce. Images are stored as base64 data URLs in state (IndexedDB chosen over localStorage for size).

**Wizard steps** (0-indexed in state, mapped in `WizardLayout.tsx`):
0. Basics — title, description, logo
1. Items — add/edit sortable items with images, year, quote, filter tags
2. Filters — create filter groups and options, assign to items via matrix
3. Theme — color presets or custom colors, hero images
4. Export — live preview (inline HTML), zip download, JSON save/load

**Zip generation** (`lib/generateZip.ts`): Assembles the sorter template files, generates `data.js` from project config, injects theme colors as CSS custom properties into `styles.css` (replacing the `THEME-START`/`THEME-END` block), and bundles item images. Also exports `generatePreviewHtml()` which inlines everything into a single HTML string for the iframe preview.

**External APIs** (`lib/musicbrainz.ts`): MusicBrainz release-group search + Cover Art Archive fetch for importing album data into items.

## Key Conventions

- Tailwind v4 via `@tailwindcss/vite` plugin (no `tailwind.config.js` — uses CSS-based config)
- TypeScript strict mode with `noUnusedLocals` and `noUnusedParameters`
- All shared types in `src/types.ts`; theme presets and defaults also live there
- Shared UI components (`ImageUploader`, `ColorPicker`, `DragList`) are in `src/components/shared/`
- Item image filenames are slugified from item names (`lib/slugify.ts`)

## Sorter Template Notes

The `sorter-template/` directory contains the output template files. `main.js` is the merge-sort engine with keyboard shortcuts, save/load via localStorage, and shareable URL generation (lz-string compressed). `styles.css` uses CSS custom properties for theming — the builder replaces the `:root` block between `/* THEME-START */` and `/* THEME-END */` markers. Vendored libs (`seedrandom.min.js`, `html2canvas.min.js`, `lz-string.min.js`) are committed; `vite.config.ts` has `assetsInclude: ['**/*.min.js']` to handle them.
