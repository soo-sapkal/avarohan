# 07 — Implementation roadmap and acceptance

## Phase 1 — Foundation
Scaffold Vite/React/TypeScript, routing, UI shell, domain types, unit handling, schema validation, project CRUD and local storage. Implement JSON import/export early. Exit: project survives reload and round-trips to a clean browser.

## Phase 2 — Engineering workspace
Build rocket editor, reference catalogue, design model registry, result/provenance UI and comparison view. Add reviewed numerical models incrementally; unsupported types show explicit status. Exit: model fixtures pass, invalid input produces no misleading results, revisions invalidate stale results.

## Phase 3 — Pattern and export
Build vector drawing representation, pattern editor, preview, page configuration, tiled PDF, SVG and optional DXF. Add 3D preview after 2D is stable. Exit: synthetic drawing export passes physical scale and pagination tests; supported engineering patterns require separate domain review.

## Phase 4 — Supporting workspaces
Implement architecture diagram, materials, BOM, inventory, FMEA and flight data import/plots. Exit: relationships persist through JSON, imports validate, exports reproduce stored data.

## Phase 5 — Reports and release
Implement grayscale technical report templates, accessibility, performance, storage error handling, optional offline cache and deployment. Exit: all end-to-end flows pass in target browsers and report layouts are visually inspected.

## Vercel deployment
Use a Git repository, commit lockfile, and import repository into Vercel as a Vite project. Build command `npm run build`, output directory `dist`, install via `npm ci`. Pin a supported Node version in package configuration. For browser history routing, add SPA fallback in `vercel.json`:
```json
{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}
```
Verify direct navigation and static asset loading on preview and production deployments. No environment secrets, serverless functions or database integrations. Use a stable production URL for browser storage continuity. Vercel deployment itself is not performed by this specification.

## Quality gates
CI: typecheck, lint, unit tests, production build and Playwright smoke tests. Test Chrome, Edge and Firefox; assess Safari separately. Test keyboard navigation, responsive layouts, empty states, corrupt imports, storage quota, stale results, large datasets and export cancellation. Verify report grayscale and font behavior, PDF dimensions and scale, JSON round-trip, no unexpected network calls and no backend dependencies. Maintain a model-reference register and release notes. Engineering model validation and physical print checks remain human responsibilities, not an application verification module.

## Open decisions
Confirm final branding, first supported canopy models, reviewed engineering references, OpenRocket formats, maximum dataset size, font licensing and target browsers. Prioritize local project portability and print correctness over advanced visualization. No implementation time estimate is committed without team capacity and model availability.
