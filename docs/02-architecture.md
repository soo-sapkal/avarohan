# 02 — Frontend architecture

## Stack
React, TypeScript (strict), Vite, React Router, Tailwind CSS, shadcn/ui, Zustand, Zod, SVG, Three.js / React Three Fiber, Plotly.js, pdf-lib, Vitest and Playwright. Pin tested dependency versions in the lockfile. Use browser File API and Blob downloads. No runtime server functions.

## Proposed repository
```text
src/
  app/                 # router, shell, providers
  features/
    projects/ rocket/ library/ design/ patterns/
    architecture/ materials/ flight-analysis/ inventory/ fmea/ reports/ settings/
  domain/
    types/ units/ models/ geometry/ validation/ provenance/
  persistence/         # storage adapter, schema, migrations, import/export
  exports/             # pdf, svg, dxf, csv, report layout
  workers/             # large data processing and export jobs
  components/          # shared UI controls and visualizations
  data/                # curated reference catalogue
  tests/
public/
vercel.json
```

## Layer contracts
Domain functions are deterministic, pure and independent of React. A model receives canonical inputs and a versioned reference record; returns typed outputs, warnings, assumptions and provenance. Geometry providers return a versioned drawing representation. Export adapters consume immutable snapshots. UI never contains duplicated engineering logic. Persistence is behind a storage adapter so it can be replaced without changing features.

Use discriminated result types (`ok`, `invalid`, `unsupported`, `error`) and distinguish missing data from zero. Do not use NaN or Infinity in persisted state. Each computed result records model ID/version, input revision and source identifiers.

## UI design
Desktop-first responsive shell: sidebar, top project selector, breadcrumbs, save status, export action. Design workspace uses inputs on the left, visualization centrally, results and assumptions on the right; collapse to tabs on small screens. Provide keyboard navigation, visible focus, accessible labels and text equivalents for charts. Use neutral surfaces, restrained accent color and consistent engineering units. Dark mode optional; reports always grayscale.

## Performance and privacy
Lazy-load 3D, Plotly and PDF modules. Move expensive file parsing/export to Web Workers where practical. Cancel stale jobs and revoke object URLs. No analytics, remote fonts or remote data requests by default. Bundle dependencies and licensed assets. Escape user strings; never execute imported JSON or render imported HTML. Apply reasonable file size, array length and nesting limits. Optional service worker caches versioned application assets; first visit requires connectivity, and updates must not delete projects.
