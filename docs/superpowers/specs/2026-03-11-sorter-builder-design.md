# Sorter Builder — Design Spec

## Context

The user has built two album sorter/voter sites (Beatles, Bob Dylan) based on the charasort framework — a vanilla JS merge-sort ranking tool. Both are structurally identical: same sorting algorithm, same UI flow, same save/share mechanism. Only the data (albums, filters, images) and theming differ.

The goal is to build a **visual builder tool** that lets a non-technical friend easily create new sorter sites for any artist/topic, with a modernized UI for the generated sorters.

## Non-Goals

- No hosting/deployment pipeline — the builder just produces a zip
- No user accounts or multi-user collaboration
- No analytics or tracking in generated sorters
- No import from existing Beatles/Dylan sorters

## What We're Building

**Two things:**
1. **The Builder** — A Vite + React SPA where users configure a sorter through a step-by-step wizard
2. **The Sorter Template** — A modern, vanilla HTML/CSS/JS sorter that the builder generates as a downloadable zip

## Builder: Wizard Flow

### Step 1: Basics
- Sorter title (e.g., "Bob Dylan Album Sorter")
- Description text (shown on the sorter's info panel)
- Upload logo image (SVG or PNG) — used as both the site logo and favicon

### Step 2: Items
- Add items with: name, year, image (file upload or URL), optional quote
- Drag-to-reorder items in the list
- Edit and delete existing items
- Image filenames auto-generated from item names (slugified)
- Each item has a "Filter Tags" section where the user assigns filter values (see Step 3)
  - On first use before any filters exist, this section shows a hint: "Create filters in Step 3, then come back to tag items"
  - After filters are defined, each item shows checkboxes for each filter group's options

### Step 3: Filters
- Create filter groups (e.g., "Filter by Decade", "Filter by Era")
- Each group has a display name, key (auto-generated from name), tooltip, and sub-options
- A summary matrix view shows which items have which filter tags assigned
- Users can also assign filter tags from this view (click cells to toggle)

### Step 4: Theme
- Color scheme: primary/accent, progress bar, background, text
- Preset themes:
  - **Classic** — Black/white with red accent (#990000), light green progress bar (based on existing sorters)
  - **Dark** — Dark background (#1a1a2e), light text, blue accent (#4361ee)
  - **Warm** — Cream background (#fdf6e3), brown text (#657b83), orange accent (#cb4b16)
  - **Minimal** — White background, gray text, no accent color
- Full custom control: color pickers for each value
- Upload hero images (left/right images for the home screen)

### Step 5: Preview & Export
- Live preview of the sorter (regenerated when user clicks "Refresh Preview")
- "Download as Zip" — generates a self-contained static site
- "Save Project" — exports project config as JSON for future editing
- "Load Project" — imports a previously saved JSON config
- **Export validation:** Requires at least 2 items and a title. Shows specific error messages for missing requirements.

## Builder: Tech Stack

- **Framework:** Vite + React + TypeScript
- **State:** Zustand with IndexedDB persistence via `idb-keyval` (localStorage is too small for image data; IndexedDB handles projects with many high-res images)
- **Zip Generation:** JSZip (client-side)
- **Styling:** Tailwind CSS
- **No backend required** — everything runs in the browser

## Builder: File Structure

```
dylan-builder/
├── package.json
├── vite.config.ts
├── index.html
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── components/
│   │   ├── Wizard/
│   │   │   ├── WizardLayout.tsx      # Step indicator + nav buttons
│   │   │   ├── BasicsStep.tsx
│   │   │   ├── ItemsStep.tsx
│   │   │   ├── FiltersStep.tsx
│   │   │   ├── ThemeStep.tsx
│   │   │   └── ExportStep.tsx
│   │   └── shared/
│   │       ├── ImageUploader.tsx
│   │       ├── ColorPicker.tsx
│   │       └── DragList.tsx
│   ├── hooks/
│   │   └── useProjectStore.ts        # Zustand store
│   ├── lib/
│   │   ├── generateZip.ts            # Assembles zip from project state
│   │   └── slugify.ts
│   └── types.ts
├── sorter-template/                   # Source files for the generated sorter
│   ├── index.html
│   ├── css/
│   │   ├── reset.css
│   │   └── styles.css                 # Uses CSS custom properties for theming
│   └── js/
│       ├── main.js                    # Merge sort engine (rewritten)
│       ├── seedrandom.min.js
│       ├── html2canvas.min.js
│       └── lz-string.min.js
└── public/
```

## Data Model

```typescript
interface ProjectConfig {
  basics: {
    title: string
    description: string
    logo: ImageAsset | null
  }
  items: Item[]
  filters: FilterGroup[]
  theme: {
    primaryColor: string
    progressColor: string
    backgroundColor: string
    textColor: string
    heroLeftImage: ImageAsset | null
    heroRightImage: ImageAsset | null
  }
}

interface Item {
  id: string
  name: string
  year: number
  image: ImageAsset | null
  quote: string
  filterValues: Record<string, string[]>  // { "era": ["folk", "electric"], "decade": ["1960s"] }
}

interface FilterGroup {
  id: string
  name: string             // "Filter by Era"
  key: string              // "era" (auto-generated from name)
  tooltip: string
  options: FilterOption[]
}

interface FilterOption {
  name: string             // "Folk (1962-1964)"
  key: string              // "folk"
}

interface ImageAsset {
  filename: string         // "bob-dylan-highway-61.jpg"
  dataUrl: string          // "data:image/jpeg;base64,..."
}
```

## Generated File Contracts

### `data.js` — Generated by Builder

```javascript
const dataSetVersion = "2026-03-11";
const dataSet = {};

dataSet[dataSetVersion] = {
  options: [
    {
      name: "Filter by Era",
      key: "era",
      tooltip: "Limit sorter to specific eras",
      checked: false,
      sub: [
        { name: "Folk (1962-1964)", key: "folk" },
        { name: "Electric/Rock (1965-1966)", key: "electric" }
      ]
    }
  ],
  characterData: [
    {
      name: "Highway 61 Revisited (1965)",
      img: "assets/album_covers/highway-61-revisited.jpg",
      quote: "How does it feel?",
      opts: {
        era: ["electric"],
        decade: ["1960s"],
        year: 1965
      }
    }
  ]
};
```

### `theme.css` — Generated by Builder (inlined into `styles.css`)

Instead of a separate `theme.js`, the builder directly generates the CSS custom properties block and inlines it at the top of `styles.css`. No runtime JS needed for theming.

```css
:root {
  --color-primary: #990000;
  --color-progress: #4CAF50;
  --color-bg: #ffffff;
  --color-text: #333333;
  --font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}
```

The sorter template's `styles.css` references these variables throughout (e.g., `color: var(--color-primary)`). The builder replaces the `:root` block with the user's chosen colors when generating the zip.

## Generated Sorter: What Changes vs. Current

### Preserved
- Merge sort algorithm with tie support
- Keyboard shortcuts (H/J/K/L, arrow keys)
- Save/load via localStorage + compressed shareable URLs
- Image preloading with progress indicator
- Results: ranking list, image export (html2canvas), text list, shareable URL
- Libraries: seedrandom, html2canvas, lz-string

### Modernized
- **Layout:** Clean card-based design, centered. Album art 200-250px during battles (up from 120px)
- **Animations:** CSS transitions between battles (cards slide in/out), animated progress bar
- **Mobile-first:** Stacked on phones, side-by-side on desktop
- **Typography:** System font stack with clear hierarchy
- **Theming:** CSS custom properties at `:root`, values baked into `styles.css` at build time
- **Results:** Top 3 get podium treatment, rest in clean list with thumbnails
- **Code quality:** Cleaner, well-structured vanilla JS (no framework at runtime)

## Zip Output Structure

```
sorter-export/
├── index.html
├── css/
│   ├── reset.css
│   └── styles.css          # Includes :root theme variables
├── js/
│   ├── main.js
│   ├── data.js              # Generated: items + filters (format shown above)
│   ├── seedrandom.min.js
│   ├── html2canvas.min.js
│   └── lz-string.min.js
├── assets/
│   ├── logo.png/svg         # Also used as favicon
│   ├── hero-left.jpg
│   ├── hero-right.jpg
│   └── album_covers/
│       ├── highway-61-revisited.jpg
│       └── ...
└── favicon.png/svg          # Copy of logo
```

## Verification Plan

1. **Builder UI:** Run `npm run dev`, walk through all 5 wizard steps, verify form inputs work
2. **State persistence:** Close tab, reopen — verify project data is restored from IndexedDB
3. **Image upload:** Upload images in Items and Theme steps, verify they display correctly
4. **Filter assignment round-trip:** Create filters in Step 3, assign to items in Step 2, save project as JSON, re-import — verify all filter-to-item assignments survive
5. **Export validation:** Try to export with 0 items — verify error message appears
6. **Zip generation:** Download zip, extract, open `index.html` in browser — verify sorter loads
7. **Sorter functionality:** Complete a full sort in the generated sorter, verify results display correctly
8. **Save/share:** Test save progress, load progress, and shareable URL generation in generated sorter
9. **Mobile:** Test generated sorter on mobile viewport (Chrome DevTools) — verify responsive layout
10. **Cross-browser:** Open generated sorter in both Chrome and Safari to verify compatibility
11. **Project save/load:** Export project JSON, re-import, verify all data including images restored
