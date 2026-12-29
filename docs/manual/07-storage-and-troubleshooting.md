# 7 · Projects, backups and troubleshooting

[Manual](README.md) · [First project](01-first-project.md) · [Release information](../11-reports-and-release.md)

## Project management

Select **Projects**. Search by name, identifier or author. Toggle between **Last updated** and **Name A–Z**. **Open** selects a project and shows its details. Check the active project whenever you return to the app. Use **Edit project** to update its name, author, identifier, revision or notes.

| Revision | How it changes | Why it matters |
|---|---|---|
| Project | Set the positive whole number in project details. Saving another record updates the timestamp without automatically incrementing this number. | Appears in document control and the JSON filename |
| Rocket configuration | Enter a label when saving the configuration | Used together with the inputs to detect stale designs |
| Design | Advances when you save over an existing design | Drawing links point to a specific revision |
| Coefficient or material | Advances when you update the source record | Earlier copies may still be present in designs or BOM lines |
| Drawing panel | Edit its revision label when changing the drawing | Appears with the panel for identification |

Use the appropriate **Save** button before switching pages. Valid Pattern studio changes save locally as you edit. A draft in a form is outside the saved project. To preserve an alternative before editing, duplicate a design or export the project. **Delete** in project details requires confirmation. There is no project recycle bin.

## Back up and restore

1. Save the open forms. Verify the current project and local storage status.
2. Choose **Export JSON** or use the download button on the project list. The default filename follows `identifier-rREVISION.json`. Because the project revision is manual, two different exports can have the same suggested name. Keep dated copies in a separate folder.
3. Save each project separately. Include original datasets, simulation files, source drawings, material sheets and issued PDFs in your handover folder. JSON preserves the editable project and parsed flight data. It cannot recreate every original source file.
4. On the destination site choose **Import**. Select an AVAROHAN JSON file and review the preview. Version 2 is current. Legacy version 1 backups without designs are upgraded with an empty design list.
5. When the internal project ID already exists, select **Import as copy** to keep both. For an intentional restore over the existing record, choose **Replace**, use **Back up original**, then **Confirm replacement**. Replacement overwrites the project. There is no automatic merge.
6. Reopen the restored project. Check the rocket label, design count, drawings, a linked component and the first and last flight samples where applicable. Keep the original backup.

The human-readable identifier and internal project ID are separate. Changing the identifier changes the filename without creating a new project identity. Give imported copies clearly distinct names. Review who will receive your files because exports can contain author names, notes, assignments and original data columns.

## Local storage and conflicts

Projects are stored in the current browser profile for a specific origin, including scheme, hostname and port. For example, localhost and 127.0.0.1 can show different project lists. The app has no server-side project account or automatic cross-device sync. Clearing site data can delete the only saved copy.

- **Storage unavailable or full** — Keep the tab open. Use **Back up current project** or **Export JSON** immediately. Preserve each project named as unsaved. Check site storage permissions and available space. After backing up, free space if appropriate and choose **Retry local save** for each affected project. Verify the warning clears before closing.
- **Changed in another tab** — Local writes pause. Export the in-memory state from each tab you need and copy any unsubmitted form text separately. Keep one tab, reload and compare the backups by importing as copies. Reconcile differences manually.
- **Some records could not be read** — The app leaves unreadable entries in storage. Back up readable work first. Check for a known good JSON backup. Avoid clearing site data while investigating.
- **Projects seem missing** — Check site address, browser, profile and private browsing status. Return to the original origin to export. Import the backup at the new address.

## Offline use

Use a production build on HTTPS or a local preview. For a local build, follow the [setup guide](../../README.md#run-locally). Load the app online and allow its service worker to install. Save and export a backup. With the same origin and profile, disconnect and reload a workspace before relying on offline use. Keep the local preview running when testing local hosting. Development mode does not provide the production offline cache.

After an application update, back up the project, close older application tabs and reopen online. Check your data and repeat the offline test. Caching application assets is separate from backing up projects.

## Limits to check before import

The project size limit applies across workspaces. A file that satisfies its individual limit can still make the project too large.

| Item | Limit |
|---|---|
| Encoded project | 2,000,000 bytes per project. Browser quota can run out earlier. |
| Project name, identifier, author | 80 characters each. Project notes and rocket source notes each allow 4,000. |
| Rocket | 1 current configuration, 20 sections |
| Simulation summary mapper | 2,000,000 bytes, 2–50,000 nonempty rows including header, up to 100 columns |
| Parachute designs | 24. Design name 80 characters, assumptions 800, coefficient source 400 |
| Pattern set | 24 panels, 30 notes per panel, 30 recent annotation undo steps |
| Polygon SVG | 256,000 bytes, 3–1,500 points per polygon |
| Pattern PDF | 200 tiles per panel, 5,000 mm per page edge. Manufacturing package limit 250 drawing sheets including overviews. |
| Architecture and materials | 100 assemblies, 500 components, 500 catalogue entries |
| BOM, inventory and FMEA | 1,000 BOM lines, 500 assets, 2,000 service entries, 500 risks |
| Flight datasets | 20 per project, 1,200,000 bytes per CSV, 2–30,000 data rows, 2–60 named columns |
| Flight mapping | One time column, 1–12 distinct measurement columns. Up to 128 characters per data cell. Offset within ±1,000,000,000 s. |
| Technical report | 500 body pages. Drawing appendix uses separate sheet limits. |

## Troubleshooting by symptom

| Symptom | What to check |
|---|---|
| Rocket values look 100 or 1,000 times too large | Verify CSV source units separately from form units. Map again from the original file. |
| Mapping rejects a row | Choose a header and a later row, map at least one positive number and skip unrelated fields. Check remaining space in source notes. |
| Save design is unavailable | Check saved rocket, design name, positive inputs, whole canopy count and any Cd's source and area convention. |
| Descent result is blank | Check eligibility, **Steady descent**, Single, count 1, projected-area Cd, source, mass, target and density. Review stale links. [Design guide](02-rocket-and-parachutes.md#calculate-and-review) |
| Candidate speed disappeared | Re-enter candidate area after changing analysis model. The field resets when you change models. |
| Assembled mass is blank | Enter known other-parts mass. Confirm positive cut area and areal density. Do not substitute zero for missing information. |
| Drawing export fails | Review the design link, enable Source for imports and Cut or Stitch for generated panels, check label placement, paper and overlap. Check all panels for package export. |
| Too many tiles | Use a larger sheet, change orientation or review the overlap. Keep actual drawing dimensions unchanged. |
| Cannot delete a record | Check its children, assignments, linked material, risks and service history. [Dependency guide](04-records-and-risk.md#find-export-or-remove-records) |
| No comparison channel | Match measurement type and exact unit. Custom channel names must also match. Check time bounds and offsets if the result is empty. |
| Flight import exceeds project size | Keep the original file. Prepare a smaller CSV with necessary columns and rows or split datasets into separate projects. Skipped columns still occupy storage. |
| Report download unavailable | Save relevant records, check the outline and resolve export errors. A default practice preview alone may not have been saved. |
| PDF contains a code in square brackets | Check the source text for a character outside the bundled font's supported set. Use an unambiguous supported label for publication. |

For the underlying validation rules, see [project format](../../src/project.ts), [record schemas](../../src/operations.ts), [flight validation](../../src/telemetry.ts) and [pattern limits](../../src/pattern.ts).
