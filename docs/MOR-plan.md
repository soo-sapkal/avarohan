# MOR redevelopment plan

**Status — Phases 1–3 implemented with the limits below.** See the [quick start](MOR-quick-start.md). The original 0.5.0 application is preserved on `avarohan-peak` at `cbe302f`. Sections 4–5 describe future work.

## The first session

Open MOR directly in **Design**. Enter a descending mass and either a target speed or a known canopy dimension. Choose a shape. Review the assumptions, see a result and inspect the canopy. Continue to **Manufacture** to print a pattern or **Reports** to download a Word document. Save or reopen work through **My designs**.

Keep the existing typography, pink and yellow accents, dark outlines and technical illustrations. Use a single prominent action per screen. On desktop place inputs beside the preview and results. On mobile stack them with the current result visible near the inputs. Put **Help** at the top right on every page. Avoid mandatory project creation, author, revision, configuration and catalogue forms.

## 1. Simplify the workspace and preserve projects

- Replace the fourteen navigation entries with Design, Manufacture, Reports and My designs. Move rocket details into a collapsible section of Design. Hide the legacy inventory, architecture, risk, deployment, simulation plots and review report menus from the primary workflow.
- Start with one unnamed draft. Name it on save. Let users add, duplicate, rename and remove parachutes inside one rocket project. Main, drogue and payload are optional labels. Each record owns its descending mass, inputs, pattern and measurements. No recovery mode selector or compartment dimensions.
- Keep manual entry for rocket mass, length, diameter, expected apogee and desired descent rate. Retain g/kg and mm/cm/m controls and optional OpenRocket or RocketPy CSV field mapping. Confirm descending mass separately when copying a rocket value. Show only inputs needed by the chosen calculation.
- Preserve existing browser keys and AVAROHAN JSON imports. Add a versioned JSON migration that keeps legacy data, unknown-to-MOR records and historical references intact. A migrated project must be exportable without losing the original records. Back up before migration.
- Store revision history inside project JSON only. For an explicit save with changed data, append a revision number, UTC time, affected design IDs and the changes needed to reconstruct the previous state. Avoid snapshots on every keystroke, duplicate media and a separate revision screen. Warn before the file limit and offer a backup.

**Acceptance** — A new user can reach the calculator without naming a project. Import a legacy fixture, save two independent designs, export, reimport and verify their values, historical records and revision sequence.

## 2. Build the two-way designer

The [Phase 2 guide](MOR-projections.md) describes the five idealised projected outlines, input conventions, checks and engineering limitations.

| Choice | User supplies | MOR returns when supported |
|---|---|---|
| Size a parachute | Target descent rate and descending mass | Required projected area and corresponding supported dimensions |
| Check a parachute | Known dimensions or projected area and descending mass | Estimated descent speed without asking for a target |

Both directions require applicable air density and a drag coefficient with a documented reference area. Keep the source, units and assumptions accessible beside the result. A **View formula** disclosure shows symbols, substitutions, units, result and model limits. Invalidate affected results on edits.

| Shape | First implementation check |
|---|---|
| Flat circular | Distinguish laid-flat diameter from projected diameter. Retain the existing round calculation and disk drawing where applicable. |
| Hemispherical | Verify the dimension convention and gore development independently of projected-area sizing. |
| Cruciform | Define arm dimensions and confirm the reference area and cutting outline. |
| Toroidal | Distinguish the central opening from an optional spill hole and document the supported geometry. |
| Elliptical | Identify the axes and profile needed for the specific model and panel development. |

For each shape, track preview, descent calculation and cutting geometry as separate capabilities. Require cited equations, conditions of use, an independent numerical check and a geometry check before enabling each relevant output. The existing round model covers only a subset. Avoid silently applying it to other shapes.

Add spill-hole controls where applicable. Label the denominator of any percentage explicitly. Offer diameter and a clearly labelled diameter ratio for circular openings. Show opening area separately. Do not infer aerodynamic corrections by simply subtracting the opening. Apply gore count, line dimensions, hems, seam allowances and reinforcement only when meaningful for the shape.

**Acceptance** — Round-trip a supported case in both directions within documented rounding tolerance. Test missing sources, unsupported shapes, no opening, invalid openings and unit changes. Show the reason whenever a result is unavailable.

## 3. Three.js preview and manufacturing

- Load Three.js on demand. Render a rotatable canopy with top, front and side presets, gore boundaries, colours, opening and dimension overlays. Fit the view after shape changes. Retain an accessible dimension table and a static fallback for unavailable WebGL. Label the view as illustrative.
- Derive preview and patterns from the same saved parameters. Keep flat and deployed dimensions clearly separated. When a validated panel model is unavailable, offer a checked external drawing import and explain the limitation.
- Reuse the existing millimetre drawing and tiling engine. Show individual gores, cut and stitch lines, applicable opening geometry, allowances, scale and a fabric layout with grain direction. Ask for usable fabric width only for layout. Distinguish area of cut pieces from fabric consumed by the layout.
- Keep tiled A4/A3 and full-size PDF, SVG and DXF in Manufacture. Include panel quantities, IDs, orientation, registration and a 50 mm calibration bar on cutting sheets. Offer a printable PDF assembly checklist. Put illustrated cutting, stitching, reinforcement and assembly guidance behind the top-right Help icon.
- Make **Estimate fabric weight** optional. It needs cut area and g/m². Offer the team's 76 g/m² nylon as a selectable example. Add separately supplied other-parts mass only when known. No mandatory material database or custom properties. Actual measured weight remains independent.

**Implementation limits** — The deployed opening updates the canopy. An independently measured flat opening updates the disk drawing and exports. Curved gores require a checked external polygon. The layout repeats one panel in a fixed orientation.

**Acceptance** — Check panel boundaries, join alignment, scale and PDF page dimensions. Physically verify a print before releasing a pattern for use.

## 4. Two editable Word reports

Use **Preliminary Report** for the theoretical report and **Complete Report** for the post-manufacturing report. A single selector chooses one, several or all saved parachutes. Keep one rocket overview and separate sections for each selected design. Retire separate PDR, CDR and FRR choices. Report exports are DOCX only.

| Content | Preliminary | Complete |
|---|---|---|
| Rocket inputs, design assumptions, cited calculations, figures and dimensions | Include | Include |
| Predicted weight | Include if calculated | Compare if calculated |
| Actual parachute weight, canopy dimensions, applicable spill-hole diameter, line length and packed dimensions | No measurement form | Require applicable measurements for each selected design |
| Manufacturing notes, photo spaces and comparison table | Design illustrations only | Include |

Show missing measurements next to the relevant design. Use an explicit non-applicable state for features absent from the design. Allow saving an incomplete draft. Block only Complete export until required actuals are present. Never fill actuals from theoretical values. Where like-for-like values exist, display actual minus theoretical in the same unit. Flag measurements for review after design changes.

Ask **Which photos do you have?** Accept one short description per line. For “photo of parachute gore cutting”, suggest the cutting subsection of the selected canopy. Let the user change the section, order, caption and reserved space before export. Place an editable blank frame with its numbered caption beside that step. Unmatched descriptions stay visible for manual placement. Uploading a photograph is unnecessary.

### Word formatting reference

Use the supplied Project_Astra_Technical_Report.docx as the visual reference. Its body paragraphs use Normal with direct formatting. Reproduce the observed layout with reusable Word styles and editable tables, equations, captions and numbering.

- A4 portrait, 21 mm left and right margins, 19 mm top and bottom.
- Times New Roman, black 12 pt base text, justified body paragraphs, 14 pt bold centred cover titles and 10 pt figure and table captions. Match section numbering, contents, footer placement and actual paragraph spacing against the original.
- Use MOR project data and TARSR attribution. Keep the original file, photographs, names and mission results out of the repository and generated templates.

**Acceptance** — Open both DOCX files in Word. Check single and combined designs, editable equations, contents, page breaks, caption numbering, empty photo frames and mixed measurement completeness. Compare representative pages with the supplied reference.

## 5. Release and usability

Test the complete path with a first-time user, from a blank draft to a saved design, a calibrated pattern PDF and a Preliminary DOCX. Reopen the JSON, enter actual measurements and produce a Complete DOCX with a photo space. Confirm that changing one design leaves the others intact. Test keyboard access, mobile layout, offline use, storage failure, legacy imports and both file formats in supported browsers.

Replace the current manual with a short walkthrough, inline help and an updated formula appendix. Keep the original documentation available on the archive branch. Release only the model capabilities that passed their checks and identify any remaining limitations in the interface.
