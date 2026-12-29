# AVAROHAN 0.4 · Project records

All records belong to the active project. Save each form before switching workspaces. Use Export JSON to preserve the complete project and its relationships. CSV downloads are filtered views, not project backups.

## Recovery architecture

Add an assembly and choose a configuration type. Record the recovery mass in kg when known. Choose an existing design revision to keep a historical reference. In Components, add a root component to the assembly and select it as the parent of any attached components. Click a diagram node to edit it. A component can have one parent and multiple children. Connections stay within one assembly. The diagram describes physical relationships only.

Reassign dependent records before removing an assembly, component, catalogue item or asset. The app rejects missing links and parent cycles. Design revision labels and BOM snapshots are historical copies and may outlive their originals.

## Materials, hardware and bill of materials

Choose a fabric preset, including TARSR's 76 gsm ripstop nylon, or add a catalogue record. Enter a numeric property with its unit and a source. Enter manufacturer ratings as documented. Fabric records with positive areal density in gsm, g/m² or g/m2 can be selected in Parachute design. The design copies the density and source revision.

On Bill of materials, choose an item and optionally link it to a component. Enter a positive quantity and its unit. A line keeps a snapshot of the catalogue record. If the item is edited or removed, the line shows Archived. To update the line, edit it and choose the new item revision. To preserve its previous specification, keep the existing snapshot.

## Inventory

Register assets by unique serial number. Record manufacture date, component assignment, location, custodian, design revision and status when available. Add dated actions and repair details under Service log. Filter by asset serial to view its history. Asset status is user-entered.

## FMEA

Create a component before adding a failure mode. Choose a scale of 1–5 or 1–10 for each record. Severity runs from least to most consequential, occurrence from least to most frequent, and detectability from easiest to hardest to detect. Record the rationale and use consistent definitions across the review. Blank scores leave RPN incomplete. RPN is severity × occurrence × detectability. Sort by RPN to group records by scale and then by descending priority. Compare only within a scale.

Print the filtered risk register in grayscale or download CSV. Review scores and mitigations separately from flight authorization.

## Flight analysis

1. Import a comma-separated simulation or telemetry export. Choose the header line if the file begins with metadata. Use 2–60 named columns and 2–30,000 data rows. Each CSV is limited to 1.2 MB. Each project supports up to 20 datasets and a total serialized size of 2 MB, including all other workspaces. Browser storage may fill earlier.
2. Enter the source, time basis and time column. Use seconds or milliseconds and nondecreasing time. Map up to 12 other columns as altitude, velocity, acceleration or custom measurements. Supply a distinct channel name and explicit units. Each mapped measurement needs at least two numeric values. Blank measurements can create a gap or cause rejection. Invalid numbers and missing times always cause rejection.
3. Select a channel and compare with a second dataset of the same measurement type and unit. Custom channels must also have matching names. Check that signals have the same meaning and direction. Open Time alignment to apply a separate offset to each dataset. The plot uses source time converted to seconds plus that offset. The default is zero.
4. Hover for nearby samples. The figure can reduce displayed samples while preserving local extremes and gaps. From and To use aligned seconds and include both endpoints. Figure SVG exports the current plot. Filtered CSV retains all source columns for selected rows of the primary dataset, in source units. Spreadsheet formula-like text is escaped.
5. JSON retains the parsed headers, raw data cells, mapping, source filename, basis, missing-data policy and offsets. CSV preambles, quoting and blank lines are not archived. Keep original files separately. No live acquisition is performed.
