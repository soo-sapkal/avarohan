# MOR · Size and check a parachute

[Quick start](MOR-quick-start.md) · [Evidence register](08-reference-register.md) · [Implementation](../src/projection.ts)

**Phase 2 model — steady-projection/1.0.** Use Design for a single fully deployed canopy. Supply the total descending mass, local air density and a drag coefficient with a documented source and conditions. The measured shape and the coefficient's reference area must agree. The application cannot verify a citation or qualify a design for flight.

## Pick a direction

- **Size** — Supply a positive target descent speed. MOR solves for required projected area and, where the outline is sufficiently specified, its deployed dimensions.
- **Check** — Choose Known measurement. Enter either a projected area in m² or the dimensions of the deployed projection in m, cm or mm. No target is required. MOR estimates steady vertical speed.
- **Record only** — Keeps the basic design details without a live calculation. Switching directions clears the previous direction's measurements. Save and duplicate first to retain the original inputs.

Mass can be entered in g or kg. MOR stores kg and m. Open **View formula** to see numerical substitution, source, assumptions and displayed results. Four significant figures are shown. Save before comparing designs or exporting reports.

## Reference area and direction

The [NASA Glenn drag equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/) defines the relationship between the drag coefficient and the chosen area. [Velocity During Recovery](https://www.grc.nasa.gov/www/k-12/VirtualAero/BottleRocket/airplane/rktvrecv.html) describes the steady balance of weight and drag. The calculation uses [standard gravity](https://physics.nist.gov/cgi-bin/cuu/Value?gn=) of 9.80665 m/s².

| Symbol | Meaning | Unit |
|---|---|---|
| m | Full mass descending together, including gear once | kg |
| ρ | Air density for the stated conditions | kg/m³ |
| Cd | Positive drag coefficient matching the deployed projection | dimensionless |
| A | Reference area of that projection | m² |
| v | Magnitude of the vertical descent speed | m/s |

At steady descent, `mg = ρ Cd A v² / 2`. In Size, `A = 2mg / (ρ Cd v²)`. In Check, `v = √(2mg / (ρ Cd A))`. Neither equation predicts inflation, opening loads, wind drift, lift, canopy interaction or drag from the rest of the vehicle. No coefficient is supplied by the shape selector.

**Synthetic round trip.** Enter 2 kg, 1 kg/m³, Cd 1, source “synthetic arithmetic check” and target 4 m/s. For a circular projection, expect 2.452 m² and 1.767 m. Change to Check and enter the unrounded area 2.4516625 m². Expect 4.000 m/s. Re-entering the rounded area may affect the final digit. These inputs test arithmetic only.

## Which dimensions belong in the form?

D and B are full projected lengths in metres. When the aspect ratio is known, enter `100 × B / D` as a percentage in Size or when checking by area. MOR uses `r = B / D` in the equations below. A missing ratio leaves A available without inventing dimensions. A spill hole requires a known containing width.

| Choice | Idealised deployed outline | A from dimensions | D from A |
|---|---|---|---|
| Hemispherical | [Circle](https://mathworld.wolfram.com/Circle.html) with projected diameter D | πD²/4 | √(4A/π) |
| Flat circular | Same projection. A laid-flat disk diameter is a separate measurement. | πD²/4 | √(4A/π) |
| Cruciform | [Equal-arm cross](https://mathworld.wolfram.com/GreekCross.html) of two perpendicular D by B rectangles. D is tip-to-tip span, B is arm width. | 2DB − B² | √(A/(2r − r²)) |
| Toroidal | [Annulus](https://mathworld.wolfram.com/Annulus.html) with outer diameter D and central opening B | π(D² − B²)/4 | √(4A/(π(1 − r²))) |
| Elliptical | [Ellipse](https://mathworld.wolfram.com/Ellipse.html) with full major axis D and full minor axis B | πDB/4 | √(4A/(πr)) |

For a cross, the two rectangles share a square B by B. Subtract it once. For a ring the source must specifically use the annular area, excluding the centre. For an ellipse, a side profile alone cannot establish the projected axes. Entering area directly is appropriate when the reference area is known independently. The dimensions inferred from an ideal outline are conditional on that outline being a good representation.

MOR asks for explicit confirmation of the coefficient basis for these three noncircular projections and for spill holes. Recheck the source whenever a relevant input changes. Ring-slot, conical, parafoil and ribbon remain illustrated records only. Older records retain their previous model or record-only state. The existing [round model benchmark](08-reference-register.md#phase-2-numerical-register) is a check of the force balance, not a physical validation of any shape.

## Spill holes

Choose **None**, **Diameter** or **Diameter ratio (%)**. Let L be D for the circular cases, arm width B for a cross or minor axis B for an ellipse. The ratio is `100 × d/L`, where d is opening diameter, not the fraction of area removed. Require `0 < d < L`. A ring already has a central opening and offers no separate spill hole.

For D = 2 m and a 10% diameter ratio on a circle, d = 0.2 m and the opening area is `πd²/4 ≈ 0.03142 m²`. The full projected reference area remains π m². Use only a coefficient applicable to the vented configuration on that full-area basis. No automatic aerodynamic correction is applied. The top view is a scaled outline and the large side illustration is generic.

## Construction and data transfer

**Construction notes** stores applicable gore count, suspension line count and length, seam and hem allowances and reinforcement notes. Enter independently sourced dimensions. The steady model does not infer panel development or structural suitability. **Shape support** identifies the existing manual flat disk and external drawing paths. None of the projected dimensions automatically becomes a cutting dimension.

New fields are retained in the project's JSON history, comparison table and design report. Older builds may reject new fields. Keep original backups. Unavailable or stale descent results are withheld until the record is corrected.

## Numerical checks

The [projection tests](../src/projection.test.ts) compare known areas with dimension-based results and invert the unrounded speed. For dimensions in metres the fixtures include circles of diameters 2 and 4 (π and 4π m²), a 3 by 1 cross (5 m²), a 4 by 2 ring (3π m²) and a 4 by 2 ellipse (2π m²). Tests also cover incomplete sources, opening bounds, unit conversions in the browser, unsupported shapes and the published terminal-speed example. These checks cover software behaviour. Measured canopy performance, model applicability and physical patterns require independent review.
