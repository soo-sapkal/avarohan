# AVAROHAN 0.5.0 manual · Archive

For the current MOR interface, open the [Phase 1 quick start](../MOR-quick-start.md).

**Version 0.5.0 · Team Anantam Rocketry and Space Research (TARSR)**

Use MOR to document a rocket recovery system, compare parachute designs, prepare drawings, track hardware, review flight data and issue technical PDFs. Each project is stored in the current browser. **Export JSON before changing browsers, devices or site addresses.**

[Start a practice project](01-first-project.md) · [Look up a formula](06-formulas.md) · [Resolve a problem](07-storage-and-troubleshooting.md)

## What can I do?

The paths below follow the site address. For example, open `/reports` on the same site where you saved your project.

| Workspace | Path | What you can do | Guide |
|---|---|---|---|
| Dashboard | `/` | Check the active project, start a project or import a backup. The illustration is decorative. | [First project](01-first-project.md) |
| Projects | `/projects` | Find, sort, open, edit, export and delete local projects. | [Project management](07-storage-and-troubleshooting.md) |
| Rocket configuration | `/rocket` | Enter measurements and section masses or copy four summary fields from OpenRocket or RocketPy CSV. | [Configuration](02-rocket-and-parachutes.md#rocket-configuration) |
| Canopy library | `/library` | Browse nine shapes and maintain project-specific drag references. | [References](02-rocket-and-parachutes.md#canopy-library) |
| Parachute design | `/design` | Record separate rocket and payload alternatives, estimate steady descent and fabric mass, compare saved designs. | [Design](02-rocket-and-parachutes.md#parachute-design) |
| Pattern studio | `/patterns` | Draw a flat disk, inspect practice panels, import polygons, annotate, measure and export drawings. | [Drawings](03-patterns-and-printing.md) |
| Recovery architecture | `/architecture` | Map assemblies, components and their physical relationships. | [Architecture](04-records-and-risk.md#recovery-architecture) |
| Materials & hardware | `/materials` | Maintain sourced properties, ratings and revisions. | [Catalogue](04-records-and-risk.md#materials-and-hardware) |
| Bill of materials | `/bom` | Record quantities against a particular item revision and component. | [BOM](04-records-and-risk.md#bill-of-materials) |
| Inventory | `/inventory` | Track serialised assets, assignments, condition and service history. | [Inventory](04-records-and-risk.md#inventory) |
| FMEA | `/fmea` | Record failure modes, rank scored risks, assign actions and print filtered results. | [Risk review](04-records-and-risk.md#fmea) |
| Flight analysis | `/flights` | Map time series, align and overlay two datasets, filter time, export figures and rows. | [Flight analysis](05-flights-and-reports.md#flight-analysis) |
| Reports | `/reports` | Generate ten types of grayscale PDF from saved records. | [Reports](05-flights-and-reports.md#reports) |
| Local storage | `/storage` | Check estimated JSON usage and manage local projects. | [Backup and recovery](07-storage-and-troubleshooting.md) |

## Choose a workflow

- **Design review** — Start with configuration, document the coefficient, save alternatives, compare them and export the parachute design report.
- **Drawing review** — Obtain flat dimensions independently, prepare panels, verify layers and scale, then generate the manufacturing package.
- **Hardware handover** — Register materials and assemblies, link components, record planned quantities and assign physical assets. Export the BOM and lifecycle summary.
- **Flight review** — Keep original files, align recorded and simulated samples, export the comparison figure and generate a post-flight report.
- **Project handover** — Include JSON for editing, original source files for traceability and PDFs for reading. A PDF cannot restore a project.

## Reading results

A recorded value comes from a user or file. A copied value retains the source revision available when it was selected. An estimate depends on the displayed model and inputs. A blank or dash can indicate missing data, an unsupported case or an outdated link. Check the accompanying status before interpreting it.

The [formula guide](06-formulas.md) maps calculations to screens, examples and implementation files. The [evidence register](../08-reference-register.md) separates team quotations, public sources and model limitations. Review documents record the project state. Engineering approval, flight decisions and physical print checks remain with the team.
