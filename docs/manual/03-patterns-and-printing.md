# 3 · Pattern studio and printing

[Manual](README.md) · [Drawing and tiling formulas](06-formulas.md#drawing-geometry) · [Drawing format](../09-pattern-studio.md)

Pattern studio handles flat geometry in millimetres. **Never transfer a projected descent diameter directly into the stitch diameter field.** The program has no conversion between inflated and manufactured geometry.

## Select a starting point

| Starting point | What to enter | What appears |
|---|---|---|
| Practice | Base width, height and allowance | A synthetic tapered panel with a narrower top and mitered corners for testing |
| Flat disk | Flat stitch diameter and radial allowance | One unvented circle with concentric stitch and cut lines |
| Import SVG | A file with one or more direct polygons | One panel per polygon with an unchanged source outline |

Select the relevant panel before editing. Give it a short ID and revision. Dimensions range from 50 to 10,000 mm. Allowances range from 0 to 100 mm. Use printable ASCII for names, revisions and notes, each up to 48 characters. Valid changes save locally. Resolve any unsaved warning before leaving. The practice panel is synthetic, including its initial dimensions.

## Import and check an outline

1. Save [panel.svg](examples/panel.svg) locally and choose **Import SVG**. The example has a 200 × 150 mm canvas and a 160 × 110 mm rectangle.
2. Select `Demo-01`. Enable **Source**. Use the ruler and pick the two top corners. Expect approximately 160 mm, allowing for pointer placement. The guarded canvas measures 204 × 154 mm.
3. Check the layer list after import. A source polygon carries no automatic stitch or cut allowance. Record what its outline means in a note.

The example shows the required structure.

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="150mm" viewBox="0 0 200 150">
  <polygon id="Demo-01" points="20,20 180,20 180,130 20,130" fill="none" stroke="black"/>
</svg>
```

Use a zero-origin viewBox matching the mm dimensions. Keep all points inside the canvas. Each polygon takes 3–1,500 points. Allowed polygon attributes are `points`, `id`, `fill`, `stroke` and `stroke-width`. Remove groups, transforms, styles, paths and holes in the source editor. Check dimensions again after conversion. Maximum file size is 256,000 bytes. The whole project can hold 24 panels.

## Inspect and annotate

- Show **Cut** and/or **Stitch** on generated panels, or **Source** on imported panels. Keep at least one contour visible. Toggle **Centerline**, **Panel ID**, **Grain** and **Annotations** as needed. The vertical guides are generic. Check their meaning against the original drawing.
- Zoom and pan to inspect details. Use the ruler for point-to-point distance. Select **Add note** and place the note on the panel. Shorten or reposition text that extends past an edge.
- Keep up to 30 annotations per panel. **Undo** steps through recent annotation changes on the active panel. It does not restore deleted panels or previous dimensions.
- Toggle **3D sheet** to tilt and rotate the flat drawing. This view provides visual inspection only. Zoom and rotation leave export scale unchanged.

## Design links

**Drawing set linked to** stores a design ID and revision for the set. A changed or deleted design or stale rocket link may block export. Review the upstream rocket and design first. Then check the panel geometry and select the intended current revision. Linking a revision never regenerates geometry.

## Choose an export

| Format | Contents and use |
|---|---|
| Tiled PDF | One selected panel split across overlapping sheets for assembly |
| Full-size PDF | Selected drawing on a custom sheet sized to the drawing, margins and footer |
| SVG | Millimetre vector drawing with groups for visible layers. The polygon importer cannot read this richer export back directly. |
| DXF | Millimetre CAD exchange with upward Y, lines, circles and text. Check units, layers and fonts in the receiving tool. |
| CSV | Selected panel's metadata, revision, source, guarded dimensions, allowance and visible layers |
| Reports → Manufacturing drawing package | Saved drawing register and tiled appendices for the set. Check for unwanted practice panels before release. |
| Export JSON | Editable project, all saved panels, settings and annotations |

Choose a base filename of 1–60 letters, digits, underscores or hyphens. Select **Format**, inspect the preview and use the export button. Use the report workspace when you need a set instead of one selected panel.

## Check a tiled print

1. Select a practice panel. Choose A0–A5, Letter or Custom, orientation, uniform margin and overlap. Check the printable rectangles. A 14 mm footer is reserved. Review the [page limits and example](06-formulas.md#paper-and-tiles).
2. Enable overview, marks, numbering and calibration. Export the tiled PDF. The overview is reduced and serves as an assembly map.
3. Print one actual tile at **100% / actual size** on the selected paper. Disable fit, shrink and automatic scaling. Measure the 50 mm bar and a known dimension physically. If either differs, stop and check paper size, printer margins and viewer scaling.
4. Arrange rows top to bottom and columns left to right. Match `R1C1` with `R1C2` horizontally and `R2C1` vertically. Superimpose the shared strip. Overlaps of at least 5 mm have matching crosses when marks are enabled. Smaller overlaps use corner guides.
5. Recheck a dimension that crosses a join. Keep the panel ID, revision, PDF and scale-check record together. The application cannot verify physical print accuracy.
