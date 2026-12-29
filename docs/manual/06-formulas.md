# 6 · Formula reference

[Manual](README.md) · [Practice project](01-first-project.md) · [Evidence and benchmarks](../08-reference-register.md)

This chapter describes the calculations implemented in **AVAROHAN 0.5.0**. The numerical examples are synthetic checks of the software. They do not qualify a real design.

| To understand this result | Open | Go to |
|---|---|---|
| g, kg, mm, cm and m | Rocket configuration and CSV mapping | [Units](#unit-conversion) |
| Projected area, diameter, candidate speed | Parachute design → Results, saved comparison, design PDFs | [Steady descent](#steady-descent) |
| Fabric and assembled mass | Parachute design → Parachute mass | [Mass](#parachute-mass) |
| Stitch, cut, guards and measurement | Pattern studio | [Geometry](#drawing-geometry) |
| Sheet sizes, tile count and scale | Pattern studio and manufacturing PDF | [Paper](#paper-and-tiles) |
| RPN | FMEA and risk tables | [Risk](#risk-priority-number) |
| Aligned time, sample selection and summaries | Flight analysis and post-flight PDF | [Data](#flight-data) |
| Estimated project size | Local storage | [Size](#storage-size) |

## Unit conversion

The rocket form converts mass to kilograms and physical dimensions to metres for storage. It reverses the conversion for display. The CSV mapper uses the selected **source** units first.

| Input | Stored value | Example |
|---|---|---|
| Grams | `kg = g / 1000` | 2500 g → 2.5 kg |
| Centimetres | `m = cm / 100` | 120 cm → 1.2 m |
| Millimetres | `m = mm / 1000` | 1200 mm → 1.2 m |
| Kilograms or metres | Unchanged | 2 kg → 2 kg |

For conversions between display units the factor is `10^(destination exponent − source exponent)`. Exponents are 0 for kg or m, 2 for cm and 3 for g or mm. For example, 120 cm × 10 = 1200 mm. The implementation shifts decimal exponents. The selector does not change the units of apogee, elevation or descent speed.

Source — [project.ts](../../src/project.ts), functions `displayUnit`, `convert` and `toSI`, and [Mapping.tsx](../../src/Mapping.tsx).

## Steady descent

**Model `steady-round/1.0`** applies to Flat circular and Hemispherical with configuration Single and one identical canopy. The user must select Steady descent and supply a documented projected-area coefficient. A valid saved result also requires a current rocket link.

| Symbol | Input or constant | Unit |
|---|---|---|
| m | Full descending mass, including attached equipment once | kg |
| g | 9.80665, standard acceleration of gravity | m/s² |
| ρ | User-entered local air density | kg/m³ |
| Cd | Drag coefficient with projected area as its reference | dimensionless |
| v | Positive target descent speed | m/s |
| Areq | Required deployed projected area | m² |
| Ac | Optional candidate deployed projected area | m² |
| Deq | Equivalent projected circle diameter | m |
| vc | Calculated terminal speed for Ac | m/s |

### Force balance and outputs

The model equates weight and drag during steady vertical descent.

$$
m g = \tfrac{1}{2} \rho C_d A v^2
$$

The solver computes a shared factor `K = 2mg / (ρ Cd)` and uses it in two independent calculations.

| Output | Formula | Interpretation |
|---|---|---|
| Required projected area | `Areq = K / v²` | Projection needed to reach the specified target under the model |
| Equivalent diameter | `Deq = √(4 Areq / π)` | Diameter of a circle enclosing Areq |
| Candidate terminal speed | `vc = √(K / Ac)` | Speed using an independently supplied candidate area |

Changing Ac alone leaves Areq and Deq unchanged. Changing the target alone leaves vc unchanged. The application requires the target even if you only want candidate speed. All supplied model values must be positive and finite. A missing Ac leaves the first two results available.

### Reproduce the first project

For m = 2 kg, ρ = 1 kg/m³, Cd = 1, v = 4 m/s and Ac = 2 m², the arithmetic is

```text
K    = (2 × 2 × 9.80665) / (1 × 1) = 39.2266 m⁴/s²
Areq = 39.2266 / 4²                 = 2.4516625 m²
Deq  = √(4 × 2.4516625 / π)         ≈ 1.766792 m
vc   = √(39.2266 / 2)               ≈ 4.428691 m/s
```

For Ac = 3 m² the last line becomes `√(39.2266 / 3) ≈ 3.616 m/s`. Use unrounded intermediate values. The Results and comparison views show four significant figures for descent outputs. The design PDF rounds calculated results to five significant figures, so the last digit can differ.

### Model boundary

The calculation assumes full inflation, a circular projected outline, constant density and Cd, and steady vertical motion. It neglects other vehicle drag, lift, wind gradients, inflation transients and canopy interactions. It does not calculate opening loads, drift, deployment timing, multiple-canopy behaviour or panel dimensions. There is no built-in Cd lookup from shape, fabric weight or historical team ranges.

See the [model register](../08-reference-register.md#phase-2-numerical-register) for the NASA Glenn force balance, NIST constant and independent OpenStax check. The benchmark checks arithmetic at published precision. It supplies no coefficient for a team canopy.

Source — [descent.ts](../../src/descent.ts) `steady`, [models.ts](../../src/models.ts) `assess`, [Results.tsx](../../src/Results.tsx) and [report.ts](../../src/report.ts).

## Parachute mass

Use **cut fabric area** for cloth. Use **deployed projected area** for descent. Use **stitch diameter** for a flat drawing. These are separate inputs with no automatic conversion.

| Symbol | Meaning | Unit |
|---|---|---|
| σ | Fabric areal density, also called GSM | g/m² |
| S | Total cut area for one canopy, including hems and seams | m² |
| E | Other parts allocated to that canopy | g |

- `cloth mass = σ × S`
- `assembled mass = cloth mass + E`

For S = 2 m² and E = 30 g, compare the same cut area across densities.

| Density | Cloth | Assembled |
|---:|---:|---:|
| 40 g/m² | 80 g | 110 g |
| 70 g/m² | 140 g | 170 g |
| 76 g/m² | 152 g | 182 g |

The estimate uses only density, area and other mass. Equal densities produce equal masses regardless of fibre or coating. Missing E suppresses only the assembled result. Explicit E = 0 makes both results equal. Missing or nonpositive density or area suppresses the estimate. The live mass readout uses up to six significant figures.

There is no automatic multiplication by canopy count, addition to the rocket, allowance calculation from a panel or line-mass lookup from inventory. Convert grams to kilograms before including a measured or estimated mass in the descending system.

Source — [fabric.tsx](../../src/fabric.tsx) `estimate`.

## Drawing geometry

All lengths here are millimetres. The preview ruler displays the Euclidean distance between two selected drawing points to two decimal places.

```text
distance = √((x₂ − x₁)² + (y₂ − y₁)²)
```

### Flat disk

For flat stitch diameter D and radial allowance a, stitch radius = D/2, cut radius = D/2 + a and cut diameter = D + 2a. The drawing guard adds 2 mm on each side, so the square canvas edge is D + 2a + 4. A 250 mm stitch diameter and 10 mm allowance give a 270 mm cut diameter on a 274 mm canvas. The guard is outside the cut line.

### Practice trapezoid

Let w be the bottom stitch width, h the stitch height and a the perpendicular allowance. The top stitch width is 0.44w, giving a horizontal inset of 0.28w per side. The following reproduces the mitered vertices before the final guard translation.

```text
W = w + 2a                         H = h + 2a
k = 0.28w / h                      q = √(1 + k²)
d = 0 for stitch, a for cut
top left x    = a + 0.28w + kd − dq
bottom left x = a − kd − dq
right x       = W − corresponding left x
top y         = a − d              bottom y = H − a + d
extension     = a(k + q − 1)
canvas width  = W + 2 × extension + 4
canvas height = H + 4
```

The drawing shifts points right by extension + 2 mm and down by 2 mm. For imported polygons there is no miter or allowance. Their original canvas gains 4 mm in each dimension. The preview's 3D sheet rotation affects only viewing.

Source — [pattern.ts](../../src/pattern.ts) `drawing` and [Board.tsx](../../src/Board.tsx).

## Paper and tiles

Let P and Q be oriented paper width and height, m the uniform margin and o the overlap, all in mm. Here m means a margin. The canvas dimensions X and Y include drawing guards.

```text
printable width  w = P − 2m
printable height h = Q − 2m − 14
horizontal step    = w − o
vertical step      = h − o
columns = max(1, 1 + ceil((X − w − ε) / (w − o)))
rows    = max(1, 1 + ceil((Y − h − ε) / (h − o)))
tiles   = rows × columns
pages   = tiles + 1 when a tiled overview is enabled, otherwise tiles
```

The footer consumes 14 mm. `ceil` rounds up to a whole number. ε = 0.00000001 mm avoids an extra tile at floating-point boundaries. Overlap must satisfy `0 ≤ o < min(w, h)`. The printable region must be at least 120 × 70 mm, each paper edge at most 5000 mm, and one panel at most 200 tiles.

**Example.** With A4 portrait (210 × 297), 10 mm margins and 10 mm overlap, the printable area is 190 × 263 and the steps are 180 × 253. The 274 × 274 disk canvas requires two columns and two rows. Four tiles plus the overview make five PDF pages.

- For a one-based tile RrCc, its origin on the drawing is `((c − 1)(w − o), (r − 1)(h − o))`.
- Full-size PDF uses `P = max(X, 120) + 2m` and `Q = Y + 2m + 14` with no overlap or overview. The minimum printable height still applies.
- PDF points = `mm × 72 / 25.4`. The overview uses a reduced scale `min(w / (w + (columns − 1)(w − o)), (h − 25) / (h + (rows − 1)(h − o)))`. Print actual tiles at 100% and [verify physically](03-patterns-and-printing.md#check-a-tiled-print).

Source — [pattern.ts](../../src/pattern.ts) `plan` and [patternPdf.ts](../../src/patternPdf.ts).

## Risk priority number

In FMEA, `RPN = severity × occurrence × detection`. Each score is an integer from 1 to the selected maximum. A high detection score means difficulty detecting the failure. A missing score leaves the result blank.

| Scale | Possible range | Example |
|---|---:|---|
| 1–5 | 1–125 | 4 × 3 × 2 = 24 |
| 1–10 | 1–1000 | 8 × 6 × 4 = 192 |

Sorting groups by scale. There is no conversion between scales or automatic risk decision.

Source — [operations.ts](../../src/operations.ts) `rpn` and [Records.tsx](../../src/Records.tsx).

## Flight data

| Operation | Calculation |
|---|---|
| Time conversion | `t_seconds = t_raw / 1000` for ms, otherwise `t_raw` in seconds |
| Alignment | `t_aligned = t_seconds + saved offset` for each dataset |
| Range | Include a row when `From ≤ t_aligned ≤ To`. Empty bounds are open-ended. |
| Channel minimum and maximum | Smallest and largest numeric readings across all saved rows of that channel |
| Missing count | Total data rows minus numeric measurements in that channel |
| Plot reduction | `stride = ceil(number of plotted rows / 400)`. At stride 1 or below, retain all. Otherwise keep each chunk's first, minimum, maximum and last samples in source order without duplicates. Keep the whole chunk if it contains a gap. |

For [flight.csv](examples/flight.csv), at a zero offset the third reading is `2000 / 1000 = 2 s`. Height ranges from 0 to 10 m. Vertical velocity ranges from −4 to 5 m/s with `5 − 4 = 1` missing reading. Missing measurements do not become zeros. The plotted line breaks at a gap. Plot reduction does not alter source rows, PDF statistics or filtered CSV selection. The app does not derive velocity from altitude or interpolate missing readings.

Source — [telemetry.ts](../../src/telemetry.ts) `samples` and `reduceSeries`, [Plot.tsx](../../src/Plot.tsx) and [report.ts](../../src/report.ts).

## Storage size

**Local storage** shows `sum of encoded project bytes / 1024` in KiB rounded to one decimal place. This is an estimate of project JSON size. Browser storage overhead and remaining quota are separate. The single-project file limit is 2,000,000 bytes.

Source — [main.tsx](../../src/main.tsx) and [project.ts](../../src/project.ts).
