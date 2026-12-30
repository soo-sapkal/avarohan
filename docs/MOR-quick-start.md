# MOR quick start

## 1. Data

Choose **Manual entry** and enter recovery mass in g or kg. Include everything that descends under this canopy. Choose **Import CSV** to map a simulation row, then confirm **Use rocket mass** if it matches the descending mass. **Open a saved project (.json)** restores a backup. Select **Next · Design**.

### Optional rocket details

Expand **Rocket details** to enter rocket mass, length, diameter, expected apogee and descent rate. Choose g/kg and mm/cm/m. The rocket fields belong to the whole project. **Use rocket mass** asks for confirmation before copying the value. Use it only when the descending mass matches the recorded rocket mass. **Use recorded rate** copies the rocket rate into the target in Size mode.

To try CSV mapping, choose a source and open **Map simulation CSV**. Select [summary.csv](manual/examples/summary.csv), header 1 and row 2. Set source units to g and mm, then map the four named values. Expect 2.5 kg, 1.2 m, 500 m and 4 m/s in SI. Save the design to retain the mapped data. Use exported comma-separated data from OpenRocket or RocketPy. The mapper reads the selected row without finding a peak or changing the sign of a velocity.

### Multiple parachutes

Expand **Manage designs** and use **New** for another canopy in the same project. **Duplicate** starts a copy of the saved inputs. Give each a distinct name and set its own recovery mass and target. **Role and notes** accepts optional labels such as main, drogue or payload. Choose **Compare with** to compare saved records. There is no combined deployment model.

A change to shared rocket details can make other designs stale. Review each affected mass and target before using **Review & save**. A changed design may also require checking and relinking its drawing.

## 2. Design

Choose a canopy. Use **Size** to enter a target speed or **Check** for known projected area or deployed dimensions. Enter any required shape ratio. Spill-hole percentages refer to diameter. Supply air density, the drag coefficient and its source. Check the area convention and any openings against your source. Select **See results**.

## 3. Results

Check the dimensions, inputs and **View formula**. Use **Back** or an earlier step to change a value. See [projection assumptions](MOR-projections.md). Choose **Save and build** and name the design. The project name defaults to that name.

## 4. Build

### Inspect the canopy

Drag to rotate or focus the canvas and use the arrow keys. Try **Top** to inspect the opening, then **Front** or **Side** to inspect the line arrangement. Use **Fit** to reset the view. **Dimensions** lists available measurements. Without WebGL, MOR shows a static illustration.

For example, choose Hemispherical → **Check** → known dimensions. Enter a 2 m projected diameter and an 18% spill-hole diameter. The opening should read 0.36 m. The surface shape and billow are illustrative. They cannot predict inflation or supply a cutting pattern.

Open **Colours**, select a gore by number or on the model, then choose its colour. Save the design to retain your choices. Changing the canopy type resets the colours.

Enter construction details and optional fabric weight. Save changes before opening **Cutting pattern & fabric layout**. The current design is selected automatically. The menu also offers a standalone Manufacture workspace for shared project drawings.

The initial practice panel is illustrative. Use independent measurements for flat disks or import a checked polygon drawing. Valid settings save automatically. Verify paper, scale and the 50 mm calibration bar before using actual-size tiles. See the [drawing guide](09-pattern-studio.md).

For a **Flat disk**, enter the flat stitch diameter and radial allowance. Enter **Flat opening cut diameter (mm)** only if you have the cut measurement. Leave it empty for a solid disk. The projected opening in Design is a reference only.

Expand **Fabric layout & checklist**. Set the number of copies of the selected panel and enter usable fabric width in mm. The layout repeats the panel in rows with the same grain orientation. Cut area counts the pieces. Fabric consumed counts the full width over the row length, including offcuts. Allow extra space for cutting gaps and defects. Check each panel separately. Download the assembly checklist PDF and use the top-right help icon for illustrated steps.

## 5. Export

Choose **Print and report**. Open **Print a cutting pattern** for the selected panel. Expand **Paper, margins & file name** to adjust print settings. A practice panel is only a test sheet. Open **Generate a report** to choose a document.

This phase retains the existing parachute design and manufacturing PDF downloads. For a drawing package, choose a set with saved panels. The Preliminary and Complete Word reports are [planned for a later phase](MOR-plan.md).

## My designs

Search by project or parachute name. Open, rename, download or delete a project. **Export JSON** saves the recorded project, including all its parachutes. Keep backups before deleting projects, changing browser profiles or moving to another host or port. Import a duplicate as a copy to preserve the existing project.

MOR reads AVAROHAN versions 1 and 2. The first change to an older project stores its original locally before writing version 3. Download it through **Original backup** in My designs before deleting a project or clearing site data. The original uses the same browser storage quota. If a save fails, keep the tab open and download the in-memory state.

Version 3 carries design revision history in the JSON file. Explicit changes record the previous affected designs and any changed project name or rocket snapshot. Drawing autosaves do not create revision entries. Previously recorded materials, inventory, risks and flight datasets remain in JSON even though the corresponding editors are hidden. Older AVAROHAN builds cannot open version 3. Projects have a 2,000,000-byte limit and up to 24 parachutes. A warning appears at 90% of the file limit.
