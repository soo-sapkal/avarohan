# MOR · Phase 3 quick start

MOR opens in **Design**. A fresh browser starts with an unnamed draft. Returning users see the active project. Choose **My designs → New project** to begin a separate one. The question mark at the top right opens help for the current workspace.

## 1. Design

1. Choose Hemispherical, Flat circular, Cruciform, Toroidal or Elliptical. Enter the full descending mass in g or kg, counting attached equipment once. Rocket details are optional.
2. Choose **Size** to enter a target speed or **Check** to enter projected area or deployed dimensions. For a noncircular projection, supply the indicated ratio when dimensions are needed. Optional spill-hole percentages are diameter ratios. Toroidal uses its central opening instead.
3. Under **Air and drag**, supply density and a projected-area coefficient with its source. Check that the source covers the selected geometry. Open **View formula** for the calculation and **Shape support** for limitations. Review [the projection guide](MOR-projections.md) before using results. Enter optional construction details or fabric weight separately. Projected dimensions are unsuitable for cutting.
4. Select **Save design** and enter a name. The optional project name defaults to the first design name. Rename the project later under **My designs**. Save form edits before navigating away.

### Inspect the canopy

Drag to rotate or focus the canvas and use the arrow keys. Try **Top** to inspect the opening, then **Front** or **Side** to inspect the line arrangement. Use **Fit** to reset the view. **Dimensions** lists available measurements. Without WebGL, MOR shows a static illustration.

For example, choose Hemispherical → **Check** → known dimensions. Enter a 2 m projected diameter and an 18% spill-hole diameter. The opening should read 0.36 m. The surface shape and billow are illustrative. They cannot predict inflation or supply a cutting pattern.

Open **Colours**, select a gore by number or on the model, then choose its colour. Save the design to retain your choices. Changing the canopy type resets the colours.

### Optional rocket details

Expand **Rocket details** to enter rocket mass, length, diameter, expected apogee and descent rate. Choose g/kg and mm/cm/m. The rocket fields belong to the whole project. **Use rocket mass** asks for confirmation before copying the value. Use it only when the descending mass matches the recorded rocket mass. **Use recorded rate** copies the rocket rate into the target in Size mode.

To try CSV mapping, choose a source and open **Map simulation CSV**. Select [summary.csv](manual/examples/summary.csv), header 1 and row 2. Set source units to g and mm, then map the four named values. Expect 2.5 kg, 1.2 m, 500 m and 4 m/s in SI. Save the design to retain the mapped data. Use exported comma-separated data from OpenRocket or RocketPy. The mapper reads the selected row without finding a peak or changing the sign of a velocity.

### Multiple parachutes

Use **New** for another canopy in the same project. **Duplicate** starts a copy of the saved inputs. Give each a distinct name and set its own recovery mass and target. **Role and notes** accepts optional labels such as main, drogue or payload. Choose **Compare with** to compare saved records. There is no combined deployment model.

A change to shared rocket details can make other designs stale. Review each affected mass and target before using **Review & save**. A changed design may also require checking and relinking its drawing.

## 2. Manufacture

Choose a **Drawing set**. Each parachute can have separate panels and print settings. **Project drawings** retains the older shared drawing set. A design link records the source revision. The initial practice panel is illustrative. Use independent measurements for flat disks or import a checked polygon drawing. Valid settings save automatically. Verify paper, scale and the 50 mm calibration bar before using actual-size tiles. See the [drawing guide](09-pattern-studio.md).

For a **Flat disk**, enter the flat stitch diameter and radial allowance. Enter **Flat opening cut diameter (mm)** only if you have the cut measurement. Leave it empty for a solid disk. The projected opening in Design is a reference only.

Expand **Fabric layout & checklist**. Set the number of copies of the selected panel and enter usable fabric width in mm. The layout repeats the panel in rows with the same grain orientation. Cut area counts the pieces. Fabric consumed counts the full width over the row length, including offcuts. Allow extra space for cutting gaps and defects. Check each panel separately. Download the assembly checklist PDF and use the top-right help icon for illustrated steps.

## 3. Reports

This phase retains the existing parachute design and manufacturing PDF downloads. For a drawing package, choose a set with saved panels. The Preliminary and Complete Word reports are [planned for a later phase](MOR-plan.md).

## 4. My designs

Search by project or parachute name. Open, rename, download or delete a project. **Export JSON** saves the recorded project, including all its parachutes. Keep backups before deleting projects, changing browser profiles or moving to another host or port. Import a duplicate as a copy to preserve the existing project.

MOR reads AVAROHAN versions 1 and 2. The first change to an older project stores its original locally before writing version 3. Download it through **Original backup** in My designs before deleting a project or clearing site data. The original uses the same browser storage quota. If a save fails, keep the tab open and download the in-memory state.

Version 3 carries design revision history in the JSON file. Explicit changes record the previous affected designs and any changed project name or rocket snapshot. Drawing autosaves do not create revision entries. Previously recorded materials, inventory, risks and flight datasets remain in JSON even though the corresponding editors are hidden. Older AVAROHAN builds cannot open version 3. Projects have a 2,000,000-byte limit and up to 24 parachutes. A warning appears at 90% of the file limit.
