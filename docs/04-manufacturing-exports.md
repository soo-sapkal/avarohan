# 04 — Pattern studio and manufacturing exports

## Drawing interface
Provide pan, zoom, fit-to-view, grid, measurement readout, panel selector and layer toggles. Layers: source outline, cut outline, stitch outline, centerline, panel ID, grain direction and user annotations. Keep geometric scale independent of viewport zoom. Allow supported model parameters and annotations to be edited; preserve source revision. Do not silently alter imported drawing geometry.

## PDF tiling requirements
Support ISO A0–A5, US Letter, custom dimensions and portrait/landscape. User chooses printable margins and overlap. Export vector PDF at actual size, never fit-to-page. Use millimetres as drawing units and convert to PDF points using 72/25.4. Each page must have the selected physical MediaBox dimensions. Determine printable viewport from page size minus margins; overlap must be nonnegative and smaller than both viewport dimensions. Tile the drawing bounding box with a consistent origin and clip each page to its viewport. Use row/column page IDs and consistent registration marks. Include a separate assembly overview and a calibration reference with stated physical dimensions. Print instructions must say actual size / 100%, disable printer scaling, and check calibration before using a printout. The overview is not a cutting template.

## Export settings
Page size, custom width/height, orientation, margins, overlap, panel selection, visible layers, page numbering, registration marks, calibration reference, overview page and file name. Preview tile boundaries and page count before export. Reject impossible margins and excessive page counts with clear messages. Preserve settings in project JSON.

## Other formats
- Full-size vector PDF: single custom-size page where supported.
- SVG: explicit mm dimensions and matching viewBox; separate named layers.
- DXF: documented units, supported primitives and explicit layer mapping; test in target CAD software before declaring compatibility.
- CSV: drawing metadata, panel identifiers and supported dimensional summaries.

## Acceptance tests
Verify PDF page boxes for A4 (210 × 297 mm) and A3 (297 × 420 mm), both orientations, custom paper, multiple tiles and single-page drawings. Verify known calibration lengths from PDF vector coordinates, clipping, alignment and overlap with synthetic non-flight drawing fixtures. Ensure changing page size changes pagination, not geometry scale. Test physical printer output independently; browser PDF correctness does not guarantee printer accuracy.
