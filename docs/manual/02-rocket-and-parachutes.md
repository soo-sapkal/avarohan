# 2 · Rocket configuration and parachute design

[Manual](README.md) · [Worked example](01-first-project.md) · [Formulas](06-formulas.md)

## Rocket configuration

A project has **one current rocket configuration**. Before replacing it for a different vehicle, export the project and create a separate project. For a revision of the same vehicle, retain the project and review affected designs after saving.

1. Enter a **Configuration revision** such as `A` or `B-02`. This is your label, independent of the project's revision number.
2. Pick **Raw data**, **OpenRocket** or **RocketPy** as input source. Enter the values manually or map a CSV row.
3. Choose units and complete the known fields. The selectors change how numbers are displayed. Check the unit beside each field.
4. Use **Add section** for up to 20 uniquely named sections with positive masses. Record how section masses relate to the full vehicle in **Source notes and assumptions**. The software does not sum sections into a recovery mass.
5. Select **Save configuration** and check the confirmation.

| Field | Unit | What to record |
|---|---|---|
| Length, Diameter | m, cm or mm | Overall measurements with the measurement convention in notes |
| Compartment length, Compartment diameter | m, cm or mm | Recovery compartment dimensions. No automatic packing check runs. |
| Rocket mass | kg or g | Mass of the vehicle in the state defined by your source |
| Liftoff mass, Burnout mass | kg or g | Separate values for each stated condition |
| Recovery mass | kg or g | Mass you intend to copy into a rocket recovery design |
| Expected apogee | m | Expected peak altitude. Identify the altitude datum in notes. |
| Launch elevation | m | Site elevation. This field also accepts zero or negative values. |
| Descent rate | m/s | Positive downward speed magnitude. Verify the phase and sign convention. |

Other supplied measurements must be positive. Leave an unknown field empty. Neither apogee nor elevation sets air density automatically.

## Map one simulation row

Download [summary.csv](examples/summary.csv) or save these lines as a comma-separated file.

```csv
apogee_m,descent_mps,rocket_g,length_mm
500,4,2500,1200
```

1. Expand **Map simulation CSV · OpenRocket / RocketPy** and select the file. Use exported CSV or comma-separated text. Native `.ork` files and Python scripts cannot be opened here.
2. Select header row 1 and data row 2 for the example. With a real export, choose rows after inspecting the file. Empty lines are skipped.
3. Set **CSV mass unit** to g and **CSV length unit** to mm, independent of the form's display units.
4. Map **Expected apogee** to `apogee_m`, **Descent rate** to `descent_mps`, **Rocket mass** to `rocket_g` and **Length** to `length_mm`. Choose **Skip** to preserve an existing field.
5. Select **Apply selected values**. Verify 500 m, 4 m/s, 2.5 kg and 1.2 m in SI. Check the appended file, row, column and unit notes. Enter recovery mass independently and save.

Each application reads one row. If the peak and the descent observation occur at different times, map only the relevant field on each pass. The mapper does not detect peaks, convert negative vertical velocity into a positive rate or identify flight phases. For all samples, use [Flight analysis](05-flights-and-reports.md#flight-analysis).

## Canopy library

| Canopy | What can be saved | Available numerical descent model |
|---|---|---|
| Flat circular, Hemispherical | Design inputs, notes, coefficient references and fabric estimates | Single-canopy steady descent with circular projected outline |
| Cruciform, Toroidal, Ring-slot, Elliptical, Conical, Parafoil, Ribbon | The same categories of design records and fabric estimates | None in this version |

Select **Add reference**. Choose the shape, enter a positive dimensionless drag coefficient (Cd), identify its area convention and record the source. Include document title, page or test ID, configuration and conditions of use. Save the reference. The library accepts **Projected area**, **Nominal area** and **Fabric surface area**. Only the first works with the current solver.

The [evidence register](../08-reference-register.md) explains why the team's historical coefficient range is not a default. An entry in the library records what a source says. The application cannot establish whether that source applies to a real canopy.

## Parachute design

On smaller screens, switch between **Inputs**, **Canopy** and **Results**. The previous and next arrows on the illustration change the selected canopy type. Check this before using them on a draft with a coefficient already entered.

### Record the configuration

1. Save a rocket first, or expand **Link a rocket before saving** from the design workspace.
2. Name the design and select **Rocket** or **Payload**. Changing assembly clears recovery mass. Changing canopy clears the coefficient details.
3. Choose **Single**, **Dual**, **Independent payload**, **Multiple parachutes**, **Cluster**, **Multistage** or **Custom**. Supply an assembly name, stage or canopy role and identical canopy count where known. Counts must be positive whole numbers.
4. For dual recovery, keep separate records such as `Vehicle A / drogue` and `Vehicle A / main` with the same assembly name. Give a separately descending payload its own mass and design. These fields document the arrangement. They do not simulate sequencing or calculate combined drag.
5. Enter **Recovery mass (kg)**. For Rocket, **Use rocket mass** copies the configuration's **Recovery mass**, even when the field named Rocket mass differs. **Use recorded rate** copies Descent rate into Target descent. Both are one-time copies.
6. Enter assumptions, then **Save design**. You can retain a record without activating a numerical model.

### Calculate and review

Under **Results**, set **Analysis model** to **Steady descent** for an eligible shape. Choose **Single** with count 1. Enter positive recovery mass, target speed and local density. Select a matching **Project coefficient** or enter a documented custom Cd, area convention and source.

The required projected area and equivalent diameter answer “What projection would meet the target under these assumptions?” The optional candidate projected area answers “What speed would this other area give?” Leave it blank to omit candidate speed. The model still requires a target. Read the [assumptions and equations](06-formulas.md#steady-descent) before interpreting either result.

When you copy a coefficient, the selector returns to **Copy a reference…**. Check the **Copied R** message and the populated fields to confirm which revision was used.

### Estimate mass per canopy

| Preset | Areal density | Source description |
|---|---:|---|
| Ripstop nylon | 76 g/m² | Previously used by TARSR, finish unspecified |
| Ripstop nylon | 40 g/m² | 20 denier, downproof |
| Ripstop nylon | 70 g/m² | Easy Sail 70, PU coated |
| Ripstop polyester | 70 g/m² | PU coated |

Choose a preset, a [catalogue fabric](04-records-and-risk.md#materials-and-hardware) or a custom material. For custom data, enter density before finalising the source because editing density clears copied provenance. Enter actual **Cut fabric per canopy** including allowances. Supply the combined mass of lines, tapes, thread and attachments in **Other parts per canopy**. Blank means unknown. Zero explicitly means no additional mass.

The displayed masses apply to one canopy. Count, BOM quantities and drawings do not feed this calculation. Account for shared hardware once when assembling your own mass record. Check whether your recovery mass already includes the parachute.

## Compare and revise

- **Duplicate** before editing to preserve an alternative. Give the copy a distinct name and save. Saving on the original advances its revision and replaces its previous values.
- Select a **Saved design** and **Compare with** another saved entry. Inspect highlighted differences, units, assumptions, model, source, assembly and rocket revision before comparing numerical outputs.
- An edited library reference does not rewrite a design's copied Cd. Select the updated reference and save a design revision to adopt it. Similarly, reselect a revised fabric to copy its details.
- A changed rocket revision, source, input origin, section list or measurement can make a saved design stale. Review the saved rocket inputs against the current vehicle. Correct the design mass and target manually where needed. Use **Relink & save** and confirm. Stale descent results are withheld until then.
- If a drawing used the previous design revision, review its dimensions and [update the drawing link](03-patterns-and-printing.md#design-links) separately.
