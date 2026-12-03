# PDFKit Pro — All-in-One Browser PDF Tools SaaS

PDFKit Pro is a commercial-grade, 100% client-side PDF toolkit built with **React**, **Vite**, **Tailwind CSS**, **pdf-lib**, and **pdfjs-dist**. Every PDF operation runs locally in the user's browser—requiring no backend server, no external API keys, and no file uploads to third-party storage.

---

## Features

### 8 Dedicated Working PDF Tools
1. **Merge PDF (`/tools/merge`)**: Combine multiple PDFs in any order with live page thumbnails, file reordering, and instant download.
2. **Split PDF (`/tools/split`)**: Extract custom page ranges, toggle individual visual thumbnails, split every page into separate files (`.zip`), or split by fixed page intervals.
3. **Compress PDF (`/tools/compress`)**: Reduce file size using lossless structural object-stream optimization (`pdf-lib`) or configurable raster compression (`pdfjs-dist` + JPEG quality slider), with real before/after byte metrics.
4. **PDF to Images (`/tools/pdf-to-images`)**: Render PDF pages onto high-DPI canvases (`1x`, `2x`, `3x`), export individual `PNG` or `JPG` files, or bundle all pages into a `.zip` archive.
5. **Images to PDF (`/tools/images-to-pdf`)**: Convert `JPG`, `PNG`, and `WebP` images into a single multi-page PDF with page-size presets (`Fit to Image`, `A4`, `US Letter`), orientation, and margin controls.
6. **Rotate & Reorder Pages (`/tools/rotate`)**: Inspect every page visually, rotate individual pages or the entire document (`-90°`, `+90°`, `180°`), reorder page positions, or remove unwanted pages.
7. **Add Watermark (`/tools/watermark`)**: Overlay custom vector text watermarks with live preview, adjustable opacity, font size, color presets, rotation angle, and placement modes (Center Diagonal, Tiled Grid, Header, Footer).
8. **Add Page Numbers (`/tools/page-numbers`)**: Stamp formatted page numbers (`1`, `Page 1`, `1 / N`, `Page 1 of N`) with custom starting index, margin, placement, and an option to skip the cover page.

### SaaS Product Pages
- **Landing Page (`/`)**: Hero quick-drop router, interactive 8-tool directory, privacy architecture benchmarks, and conversion workflow.
- **Tools Directory (`/tools`)**: Searchable and filterable catalog of all 8 PDF utilities.
- **Pricing (`/pricing`)**: Monthly/Annual billing toggle, transparent feature comparison matrix, and interactive plan preview modal.
- **Workspace Dashboard (`/dashboard`)**: Persistent local processing history (`localStorage`) tracking jobs, total pages processed, cumulative file-size savings, search/filter, and one-click history reset.

---

## Tech Stack

- **Framework**: React 19 + Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **PDF Manipulation**: `pdf-lib` (merging, splitting, rotating, watermarking, page numbering, structural compression)
- **PDF Rendering**: `pdfjs-dist` (client-side canvas previews, thumbnails, PDF-to-image export, raster compression)
- **Archive Bundling**: `jszip` (multi-file `.zip` exports for Split PDF and PDF to Images)
- **Icons & Motion**: `lucide-react`, `motion`
- **Testing**: `vitest` (real `pdf-lib` binary processing verification)

---

## Installation

Prerequisites: **Node.js 20+** and **npm**.

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (runs on http://localhost:3000)
npm run dev
```

### Other Useful Scripts

```bash
# Run automated unit tests for all PDF processing engines
npm test

# Type-check the codebase
npm run lint

# Create an optimized production bundle in dist/
npm run build

# Preview the production build locally
npm run preview
```

---

## How to Customize Colors & Logo

### 1. Brand Colors & Typography
Open `src/index.css` to adjust the CSS custom properties and Tailwind theme tokens:

- **Primary Accent**: Replace `#1D4ED8` / `blue-700` classes (or update `--color-brand-primary` in `src/index.css`) to match your brand palette.
- **Typography**: `index.html` loads `Plus Jakarta Sans` (headings), `DM Sans` (body copy), and `JetBrains Mono` (tabular file sizes and counters). Update the Google Fonts `<link>` in `index.html` and the `@theme` font variables in `src/index.css` to swap fonts globally.

### 2. Brand Name & Logo
- **Logo Component**: Edit `src/components/BrandMark.tsx` to replace the inline geometric SVG mark or change the `"PDFKit Pro"` wordmark.
- **Favicon**: Replace `public/favicon.svg` with your own vector icon.
- **Page Metadata**: Update `<title>` and `<meta>` descriptions in `index.html`.
- **Pricing & SaaS Copy**: Edit `src/data/plans.ts` and `src/data/tools.ts` to customize tier pricing, limits, and tool descriptions.

---

## How to Deploy to Vercel

This project includes `vercel.json` with SPA fallback rewrites so all nested routes (such as `/tools/merge` or `/dashboard`) resolve properly on refresh.

### Option A: Deploy via Vercel CLI
```bash
npm install -g vercel
vercel --prod
```

### Option B: Deploy via Git Integration
1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in the [Vercel Dashboard](https://vercel.com/new).
3. Keep the detected **Vite** framework preset:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **Deploy**. No environment variables are required.

---

## Browser Compatibility

Tested on modern evergreen browsers including **Google Chrome**, **Microsoft Edge**, **Firefox**, and **Safari** across mobile, tablet, and desktop viewports.
