# Team Anantam Rocketry and Space Research (TARSR)

## Recovery Lord evidence

The local root is `D:\TARSR Content\Team anantam New\Recovery Lord`. Local files stay outside the browser bundle.

| File and location | Verbatim evidence | Use |
|---|---|---|
| basic_Calculatios.xlsx, Sheet1 A3 and C3 | “Weight of rocket” · “kg” | Record rocket mass separately from recovery mass. |
| basic_Calculatios.xlsx, Sheet1 A4 and C4 | “Height of rocket” · “m” | Record axial length in metres. No example dimensions imported. |
| Coeff of drag.xlsx, Sheet1 B1:C2 | “Type” · “Cd” · “Flat ciricular” · “0.75-0.8” | Original spelling retained. These cells omit the area convention and experimental conditions. No range is used in calculations. |
| nasa-sl-2024-arw-recovery-systems-508.pdf, PDF page 26 | “Both main and drogue systems deploy as expected” | Vocabulary for separate dual recovery roles only. |

The team specified “ripstop nylon 76gsm” in this conversation. Coating, permeability and strength remain unspecified. Report.docx could not be opened as a DOCX archive. No evidence was taken from it.

## Public sources and limits

- [NASA Glenn, Drag Equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/) calls the selected area a “reference area”. Keep the area convention with each coefficient. The team workbook does not establish a projected-area coefficient for any canopy.
- [OpenRocket, Advanced Flight Simulation](https://wiki.openrocket.info/Advanced_Flight_Simulation) documents “Comma-Separated Value (.csv)” output. [RocketPy, First Simulation](https://docs.rocketpy.org/en/develop/user/first_simulation.html) describes exporting “specific data from your RocketPy simulations to CSV files”. Map selected rows and columns explicitly. Select g or kg for mass and m, cm or mm for length. Confirm apogee in metres and positive descent magnitude in m/s. Do not treat total speed as descent rate or altitude as apogee without checking the row.
- Fabric examples from extremtextil include [40 gsm downproof nylon](https://www.extremtextil.de/en/ripstop-nylon-downproof-soft-20den-40g-sqm/71020.TRRED), [70 gsm Easy Sail nylon](https://www.extremtextil.de/en/ripstop-nylon-pu-coated-easy-sail-70-70g-sqm-special-price/73089.GRAU) and [70 gsm PU-coated polyester](https://www.extremtextil.de/en/polyester-pu-coated-70g-sqm/70278.SW). These are material records only. Their suitability for a parachute has not been assessed.

## Estimate convention

Multiply cut fabric area in m² including seam and hem allowances by areal density in g/m². Add the combined mass in grams of all remaining parts once per canopy. Missing component mass leaves the assembled result blank. The result excludes shared assembly hardware unless allocated explicitly. Each result applies to one canopy regardless of count. Illustrations and drag areas never supply cut dimensions.

## MOR projection model

See [steady-projection/1.0](MOR-projections.md) for the two-way solver, the supported reference shapes, source links, test cases and limits. The restrictions below apply to the original steady-round/1.0 solver.

## Phase 2 numerical register

### steady-round/1.0

[Velocity During Recovery by Tom Benson, NASA Glenn](https://www.grc.nasa.gov/www/k-12/VirtualAero/BottleRocket/airplane/rktvrecv.html) describes terminal descent when “the drag is equal and opposite to the weight”. The model uses the deployed cross section as reference area. [NIST standard acceleration of gravity](https://physics.nist.gov/cgi-bin/cuu/Value?gn=) supplies g = 9.80665 m/s².

- Assume a single, fully open canopy with a circular projected outline, vertical steady motion, constant density and constant positive drag coefficient. Neglect other vehicle drag, lift, wind gradients, inflation and interaction. The application restricts this estimate to flat circular and hemispherical records. Neither shape supplies a coefficient by itself.
- Enter total descending mass m in kg, local air density ρ in kg/m³, target speed v in m/s and dimensionless Cd referenced to projected area. Record the source and conditions for that coefficient. Include all attached recovery gear once in m. Estimated fabric mass is never silently added.
- Solve mg = ρ Cd A v² / 2 for projected area A. Report the equivalent projected diameter √(4A/π). An independently entered candidate projected area enables a terminal speed estimate √(2mg/(ρ Cd A)). Values are displayed to four significant figures.
- [OpenStax College Physics 2e, §5.2, equation 5.23](https://openstax.org/books/college-physics-2e/pages/5-2-drag-forces) reports 44 m/s for 85 kg, density 1.21 kg/m³, Cd 1.0 and area 0.70 m² using g = 9.80 m/s². The implementation agrees at the published precision. This checks the force balance using a skydiver example. It does not establish parachute performance or a design coefficient.
- Saved designs preserve model version, inputs, reference snapshot and rocket revision. Results are recomputed on demand. Changes to the linked rocket suppress descent estimates until relinked. Old record-only designs remain record-only.
- Cruciform, toroidal, ring-slot, elliptical, conical, parafoil and ribbon remain catalogue-only. No manufacturing geometry, opening force, multi-canopy performance or flight approval is implied. TARSR engineering review of real designs remains outstanding.
