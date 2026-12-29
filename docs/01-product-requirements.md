# 01 — Product requirements

## Users and navigation
Single-user browser workspace intended for student recovery engineers. No role enforcement; author and reviewer names are descriptive metadata only. Multiple projects may exist on one browser profile. Use a persistent project selector and sidebar.

| Workspace | Responsibilities |
|---|---|
| Dashboard | Recent projects, design summaries, storage usage, export shortcuts |
| Rocket configuration | Rocket dimensions, masses, sections, environmental inputs and imported source records |
| Canopy library | Geometry catalogue, drag coefficient references and custom entries |
| Parachute design | Model selection, inputs, derived results, assumptions and comparisons |
| Pattern studio | Panel geometry, annotations, 2D/3D previews and export settings |
| Recovery architecture | Component relationship diagram and separate recovery assemblies |
| Materials and hardware | Catalogue, component properties, supplier records |
| Flight analysis | Imported simulation and telemetry plots, historical comparisons |
| Inventory | Serialized assets, assignment, repairs and service history |
| FMEA | Risk register and mitigation records |
| Reports | Engineering reports, BOM and manufacturing drawing packages |
| Settings | Units, appearance, storage, backup, import and export |

## Main workflow
1. Create project with name, identifier, author and revision.
2. Enter rocket configuration; identify the mass associated with each recovery assembly, not merely the launch mass.
3. Select a supported canopy type and coefficient reference. Display the source and reference-area convention before accepting inputs.
4. Enter required design parameters. Show missing or incompatible values inline. Recompute derived results only when inputs are valid.
5. Open pattern studio; select panel options supported by the model. Review drawing dimensions and export configuration.
6. Export a tiled PDF or vector file; export a formal design report and BOM when required.
7. Save project, download JSON backup, and optionally import that file on another device.

## Functional requirements
- CRUD for projects, rocket configurations, assemblies, designs, catalogue entries, asset records and FMEA entries.
- Duplicate a design to compare alternatives without overwriting the original.
- Preserve design revision identifiers and timestamps. Mark reports and cached results stale when inputs change.
- Allow SI and selected display units; store canonical SI values with explicit units for imported data.
- Search, sort and filter library entries, materials, inventory and projects.
- Use empty states and actionable errors; never silently substitute missing engineering inputs.
- Provide undo for pattern annotation edits and confirmation for destructive project operations.

## Scope exclusions
No backend, cloud sync, collaboration locks, account system, experimental testing module, recovery verification module, automated flight certification, live tracking service or deployment-control firmware. Flight analysis is retrospective or based on imported simulation data. No requirement to integrate with the team's management platform in this release.
