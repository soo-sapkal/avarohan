# MOR — Recovery Engineering Suite

Start with the [MOR redevelopment plan](MOR-plan.md) for the proposed product. The numbered documents describe the original AVAROHAN scope and implementation.

For the released application, see the [user manual and feature index](manual/README.md), [worked example](manual/01-first-project.md) and [formula reference](manual/06-formulas.md).

Implementation specification for TARSR. Build a static, offline-capable (after initial load), browser-first engineering workspace. No backend, accounts, telemetry collection, external database or paid APIs. Vercel serves the compiled application. The name and stack are provisional choices.

## Reading order
1. `01-product-requirements.md` — scope and workflows
2. `02-architecture.md` — stack, source tree and UI
3. `03-engineering-workspaces.md` — engineering inputs, outputs and geometry contracts
4. `04-manufacturing-exports.md` — pattern editing and print-ready exports
5. `05-persistence.md` — local storage and portable project schema
6. `06-reports-and-assets.md` — reports, inventory, simulation imports and FMEA
7. `07-roadmap-and-acceptance.md` — implementation sequence, tests and deployment
8. [Reference register](08-reference-register.md)
9. [Pattern Studio](09-pattern-studio.md)
10. [Project records](10-supporting-workspaces.md)
11. [Reports and release](11-reports-and-release.md)

## Non-negotiable constraints
- All computations and file operations run locally in the browser.
- No recovery verification or experimental testing modules; no associated test-report or approval workflows.
- Retain FMEA as a design risk register, not a flight certification workflow.
- Reports use Times New Roman and grayscale; the application UI can use a modern design system.
- Never label an unvalidated calculation or pattern flight-ready. Preserve source, units, assumptions and model limitations.
- All exports must be reproducible from a saved project. JSON is the portable source of truth; browser storage is a convenience, not a backup.

## Definition of done
A user can create a project, select a supported canopy model, enter rocket and recovery parameters, inspect calculated results and pattern previews, export correctly scaled print files, save and reload the project locally, transfer it by JSON, and produce formal technical documentation. Unsupported models are clearly marked rather than returning invented results.
