# MOR

**[MOR redevelopment plan](docs/MOR-plan.md)** — The original AVAROHAN 0.5.0 release is preserved on `avarohan-peak`. The current build carries the new name. The plan describes the simpler workflow proposed for the next release.

**[User manual](docs/manual/README.md)** · [First project](docs/manual/01-first-project.md) · [Formula reference](docs/manual/06-formulas.md) · [Backup and troubleshooting](docs/manual/07-storage-and-troubleshooting.md)

Local-first recovery engineering workspace for TARSR. See the [implementation specification](docs/README.md) and [visual reference](docs/mediagremlin.com-DESIGN.md).

## Run locally

Use Node 24 and npm.

```sh
npm ci
npm run dev
```

For offline support, run `npm run build` followed by `npm exec vite preview`. Open the local URL and let the service worker install before disconnecting. Static deployments serve `dist` over HTTPS with a fallback to index.html.

## Current scope

- Manage project metadata and one rocket configuration per project. Use the save buttons before navigating away. Lengths and masses are stored in metres and kilograms.
- Browser storage is specific to the site, port and browser profile. Export JSON for backup. Import accepts version 1 and 2 files up to 2 MB, validates records and previews conflicts.
- Kestrel I is a removable example. The dashboard illustration is decorative. The nine canopy entries support design records and illustrative views. The [numerical register](docs/08-reference-register.md) documents the steady descent estimate and its independent benchmark.
- In Parachute design, select a rocket or payload assembly, enter SI inputs, and save an alternative. Missing values remain blank. A custom coefficient needs an explicit reference area and citation. Changing canopy clears the coefficient record. Changing assembly clears mass.
- Duplicate to retain an alternative, then compare saved values. Saving edits replaces the previous revision. Each design keeps a rocket snapshot and flags changes until explicitly relinked. Up to 24 designs fit per project, subject to the overall JSON limit.
- [Pattern Studio](docs/09-pattern-studio.md) supports manual flat disks, synthetic practice panels, polygon SVG imports and vector exports. [Project records](docs/10-supporting-workspaces.md) cover architecture, materials, BOM, inventory, FMEA and flight analysis. [Reports and release](docs/11-reports-and-release.md) covers all ten PDF templates, limitations and deployment.

## Checks

Run `npm test` for schema and unit tests. Run `npm run build` before `npm run test:e2e`. Run npm run lint for the lint gate. Browser tests use installed Chrome, Edge and Playwright Firefox on port 43879. Install the Firefox runtime with npx playwright install firefox.


## Steady descent workflow

1. Save a rocket configuration. In Canopy library, add a project coefficient with a projected-area convention, source and applicable conditions.
2. Open Parachute design. Name the design, choose flat circular or hemispherical, select Single, and enter one canopy. Enter the full descending mass, target speed and local density.
3. In Results choose Steady descent. Copy the matching project reference or supply a documented coefficient directly. Enter a candidate projected area for an independent speed estimate.
4. Save the revision. Duplicate it to compare alternatives. Projected diameter is unsuitable for cutting fabric. Read the model assumptions before interpreting results.


