# AVAROHAN 0.5.0 · Reports and release

## Creating a report

Save the records that belong in the document, open Reports and select a document. Expand the numbered outline to inspect the sections. Each export sends a snapshot of the active project to a dedicated local worker. Cancel export stops the worker. Changes made later cannot update a downloaded document. Export another copy after revising a design.

| Document | Saved inputs |
|---|---|
| Recovery design | Rocket configuration, recovery assemblies, parachute designs and risks |
| Parachute design | Design revisions, inputs, sources, assumptions and applicable estimates |
| Manufacturing drawing package | Drawing register, reduced overviews and all panel tiles using the saved paper settings |
| Bill of materials | Saved catalogue revisions, specifications, components and quantities |
| Failure modes and effects analysis | Scales, scores, failure modes, effects, causes, actions, status and rationale |
| Post-flight analysis | Each imported dataset and mapped channel, statistics and time plots |
| Asset lifecycle | Serial numbers, recorded status, assignments, service and repair records |
| PDR | Rocket, architecture and risks |
| CDR | Architecture, designs, BOM and risks |
| FRR | Architecture, inventory and risks |

An empty report is disabled. A partial report identifies missing sections. Stale rocket links suppress estimates. A stale drawing link blocks package generation until reviewed. Review extracts document records only. They do not certify a system or decide readiness.

## Reading the PDF

The report body is A4 with 11 pt text, 14–16 pt headings, numbered tables and grayscale figures. The revision table uses the project update date in UTC. The app bundles Tinos under the SIL Open Font License as a Times New Roman fallback. Characters outside its Latin subset are represented by Unicode codes. Long tables repeat headers. Report bodies are limited to 500 pages.

The manufacturing appendix uses Pattern Studio sheet sizes, separate panel page identifiers and a 250-sheet combined limit. It forces registration marks, overviews, numbering and calibration. Print at 100% with scaling disabled. Check the 50 mm reference physically before using any tile. See [Pattern Studio](09-pattern-studio.md).

Post-flight figures use all mapped rows with saved time offsets. Tables use the full numeric series. Figures preserve extremes through downsampling. Transient comparison filters are excluded. Use Flight analysis for filtered CSV and comparison figures.

## Release procedure

Use Node 24, npm ci, npm run lint, npm test and npm run build. Run npm run test:e2e with Chrome and Edge installed and the Playwright Firefox runtime installed using npx playwright install firefox. The Windows CI workflow runs these checks. The local browser suite uses port 43879. Browser profiles are isolated. The release output is dist. No environment variables or server-side services are required.

Vercel should use the repository root, npm ci, npm run build and dist. The supplied vercel.json routes direct workspace links to the application. Check /reports, /patterns and a downloaded PDF on the preview origin before promoting it. Keep the production origin stable. Back up projects in JSON before switching origins. Close previous application tabs and reopen to activate an updated service worker.

## Release notes

- Added ten formal PDF templates and a cancellable worker with bundled fonts.
- Added a keyboard skip link, menu keyboard handling, labelled controls and immediate backup and retry actions after storage failures.
- Added browser release checks, automated accessibility checks on Reports, transfer fixtures, stale-result tests and offline cache coverage.
- Saved project envelope version 2 remains compatible. No remote project uploads are required.
