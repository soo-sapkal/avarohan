# 1 · First project from start to finish

[Manual](README.md) · [Next — Rocket and parachutes](02-rocket-and-parachutes.md)

This exercise uses **invented numbers for checking the interface**. Keep the project separate from flight records. None of the sample values is a recommended design input.

## Open the app

Use the team's existing site address if available. For a local installation, follow the [run instructions](../../README.md#run-locally) and open the address printed by Vite. Use a normal browser profile. To work offline, use a production build and [test the cache](07-storage-and-troubleshooting.md#offline-use) before disconnecting.

Use the navigation labels in this guide. On a narrow screen, open the navigation menu first. Keyboard users can press Tab to reach **Skip to workspace**, then Enter to move past navigation. Use Tab and Shift+Tab to move between controls.

## 1. Create a clean record

1. Select **New project**. The initial Kestrel I sample can remain separate.
2. Enter project name `Training 01`, identifier `DEMO-01` and your name as author. Put `Synthetic exercise only` in notes.
3. Choose **Create project**. Check the active project name before continuing.

## 2. Save a rocket

1. Open **Rocket configuration**. Set **Configuration revision** to `A`.
2. For manual entry, select **Raw data**, grams and millimetres. Enter rocket mass `2500`, length `1200`, expected apogee `500` and descent rate `4`. Alternatively use the [CSV example](02-rocket-and-parachutes.md#map-one-simulation-row).
3. Enter **Recovery mass** separately as `2000` g or `2` kg. Record that the exercise assumes a descending assembly of 2 kg. Leave unknown fields blank.
4. Choose **Save configuration**. Check for the saved message. When displayed in SI, rocket mass should be 2.5 kg and length 1.2 m.

## 3. Produce an estimate

1. In **Canopy library**, add a reference for **Flat circular**. Use Cd `1`, **Projected area** and source `Synthetic training example only, constant coefficient`. Save the reference.
2. In **Parachute design**, name the design `Demo A`. Choose **Rocket**, **Flat circular**, **Single** and **1** identical canopy.
3. Set recovery mass to `2` kg, target descent to `4` m/s and air density to `1` kg/m³. Check each value after using any copy buttons.
4. In **Results**, choose **Steady descent** and select the saved project coefficient. Enter `2` m² as candidate projected area.
5. In **Parachute mass**, select 76 g/m² ripstop nylon. Enter cut fabric `2` m² and other parts `30` g. The two area inputs happen to match in this exercise. They have different meanings and are entered independently.
6. Choose **Save design**. Expect revision 1.

| Readout | Expected value | Meaning |
|---|---:|---|
| Required projected area | 2.452 m² | Area for the requested speed under the model |
| Equivalent diameter | 1.767 m | Diameter of a circle of that projected area |
| Candidate speed | 4.429 m/s | Speed for the independently supplied 2 m² |
| Fabric | 152 g | One canopy's cloth |
| Assembled estimate | 182 g | Cloth plus the specified other parts |

See [worked calculations](06-formulas.md#steady-descent) if your values differ. No step automatically adds 182 g to recovery mass.

## 4. Preserve and compare an alternative

Choose **Duplicate**, name the copy `Demo B` and change only the candidate area to `3` m². Save, then select Demo A under **Compare with**. Candidate speed should fall to **3.616 m/s**. Required area and fabric mass should stay unchanged. If both rows show the same value, check that the comparison uses two saved records.

## 5. Hand over the exercise

1. Open **Reports** and select **Parachute design report**. Inspect the outline, download the PDF and find both names.
2. Choose **Export JSON**. Keep this file with the report.
3. To practise restoration, **Import** the JSON into the same browser, choose **Import as copy** and open the copy. Check both designs and the rocket revision. Leave the original intact.
4. Continue with [a practice drawing](03-patterns-and-printing.md), [a linked component and risk](04-records-and-risk.md) or [a sample flight](05-flights-and-reports.md).
