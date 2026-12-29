# Pattern Studio · drawing format 1

Open **Manufacture** and choose a drawing set. Projects hold up to 24 panels within the project JSON budget. Every export includes one selected panel. Export project JSON to transfer all panels and notes. An optional link records a design ID and revision for the drawing set. After the design or rocket changes, review the drawing and explicitly relink it before exporting.

## Geometry

- Practice creates a synthetic tapered panel for print checks. The stitch line is a trapezoid with a top width of 44% of the base. Its allowance is a perpendicular offset with mitered corners. It has no aerodynamic interpretation.
- Flat disk creates a circle from a user-specified flat stitch diameter. Cut radius equals half that diameter plus the radial allowance. Enter an optional flat cut diameter for the central opening. MOR draws this circle on the Cut layer without adding any inner allowance. For flat stitch diameter D, radial allowance a and opening diameter d in mm, the cut area per disk in m² is π × ((D/2 + a)² − (d/2)²) / 1,000,000. The starting measurements are editable examples. No projected dimension from the descent calculator feeds this drawing.
- Import SVG accepts plain polygon children with coordinates in millimetres, one polygon per panel. The root needs explicit mm width and height with a matching zero-origin viewBox. Use dimensions between 50 and 10,000 mm, 3–1,500 points per polygon and printable ASCII IDs. Transformed paths, splines, compound shapes, groups and holes are unsupported. Verify the original drawing and scale independently before import.
- Imported polygons keep their coordinates. A 2 mm guard around the canvas protects stroked edges. The optional grain and centerline layers are vertical canvas guides. Check their orientation before printing. Each annotation has its own location in millimetres. The editor keeps up to 30 undo steps for annotations on the active panel.
- Select the ruler and pick two points to measure. Select T to add a note. The 3D view rotates a planar sheet for inspection. It does not predict an inflated surface. Zoom, view rotation and the grid never change export scale.

## Printing

1. Select paper, orientation, uniform margin and overlap. The preview shows the printable rectangles. A 14 mm footer band is reserved above the bottom margin. Printable dimensions must be at least 120 × 70 mm. The PDF limit is 200 tiles and 5,000 mm per page edge.
2. Keep the overview and 50 mm calibration enabled. Print the first cutting page at **actual size / 100%**. Disable scaling, fit and shrink options. Measure the calibration bar and a known drawing dimension before proceeding. The reduced overview is never a cutting template.
3. Arrange rows top to bottom and columns left to right. Each tile advances by its printable span minus overlap. For overlaps of at least 5 mm, align matching crosses in adjacent strips. Smaller overlaps use corner guides only. Check printer margins and alignment independently.
4. Full-size PDF creates one custom page containing the drawing, margins and footer. Printer and viewer page-size support varies.

## Exchange

- SVG contains mm dimensions, a matching viewBox and named layer groups. This layered output has richer geometry than the polygon-only importer. Keep JSON for editing.
- DXF uses millimetres ($INSUNITS = 4), positive Y upward, LINE segments, CIRCLE and TEXT. Layer names follow the editor with underscores replacing spaces. Line styles may vary by CAD program. Check dimensions and fonts in the target program before use.
- CSV lists panel name, revision, type, source, guarded canvas dimensions, allowance and visible layers.
- Engineering review, physical printer verification and target CAD checks remain external. There is no automatic gore provider for unsupported canopy models.
