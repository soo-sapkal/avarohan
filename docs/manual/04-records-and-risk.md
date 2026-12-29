# 4 · Components, materials, inventory and risk

[Manual](README.md) · [Reports](05-flights-and-reports.md#reports) · [RPN formula](06-formulas.md#risk-priority-number)

A **catalogue item** describes a specification. A **component** describes a position in the recovery system. A **BOM line** records a planned quantity. An **asset** identifies an individual physical item. Keep these records separate so you can distinguish a change in specification from a repair to a particular item.

## Suggested order for a new project

1. Save a material named `Ripstop nylon 76 gsm`.
2. Create an assembly named `Primary` and a component named `Canopy` using the material.
3. Add a BOM line for `2.5 m²` linked to Canopy.
4. Register a physical asset with a unique serial such as `DEMO-001`. Attach a dated service entry.
5. Add a failure mode against Canopy. Export the project and check the linked records after importing a copy.

These are training records. The quantity is illustrative. You can also begin with an assembly and add the material link later.

## Materials and hardware

1. Open **Materials & hardware**. Choose a fabric preset or **Add material**. Select Fabric, Line, Webbing, Hardware or Other.
2. Enter a distinct name. Include the variant, thickness or grade where useful. Add supplier, source and notes.
3. For a numerical property, enter a property name, numeric value and unit together. A property or rating requires a source. Keep the manufacturer's rating wording and applicable test conditions with the source. Each record has one structured numerical property.
4. Select **Save material**. Check the entry before linking it to a component or BOM line.

For example, select **Ripstop nylon · 76 gsm** and save it. A project fabric appears in Parachute design when its category is Fabric, the value is positive and the unit is `gsm`, `g/m²` or `g/m2`. Confirm the property really is areal density. A line rating or fabric strength does not establish a usable fabric mass.

Editing an item advances its revision. A component points to the catalogue item. Saved designs and BOM lines keep copies of the values they used. Review each separately after changing the catalogue.

## Recovery architecture

1. Choose **Add assembly**. Enter a name and configuration type. Record recovery mass in kg if known. Select a design revision if relevant, then **Save assembly**.
2. Open **Components** and **Add component**. Enter a name and select the assembly. Leave the parent empty for a root. Optionally link the catalogue item. Save.
3. Add another component in the same assembly and choose the first as parent. Describe the relationship in words. Click a diagram node to inspect or edit it.

Each child has at most one parent. Parents can have several children. A parent must belong to the same assembly. The app rejects circular relationships. The diagram records relationships without computing load paths, strength or automatic mass totals. A selected design revision is a historical label.

## Bill of materials

Choose **Add BOM line**, select the item revision, enter a positive quantity and unit, and optionally select the component that uses it. Add notes about the quantity basis, then **Save BOM line**. Keep different units in separate lines.

**Archived** means the stored catalogue snapshot no longer matches the current revision or the original item is gone. To reproduce an earlier specification, retain the snapshot. To adopt a change, edit the line, explicitly choose the new item revision and save. Compare the old and new details before issuing the next BOM.

A quantity in square metres does not populate the design's cut fabric field. BOM lines do not allocate serial numbers or change asset status.

## Inventory

- **Register** — Choose **Add asset**, enter a name and unique serial number. Optionally record manufacture date, location, custodian, component, design revision and notes.
- **Assign** — Edit the asset when responsibility or location changes. Choose Stored, Assigned, Under repair or Retired, then save.
- **Service** — In **Service log**, choose **Add service entry**, identify the asset, enter the date and action and record repair details. Filter by serial to verify the history.
- **Close work** — Update the asset status separately after recording the service. A service entry does not automatically change operational status. Use the Asset lifecycle summary for handover.

## FMEA

Failure modes and effects analysis (FMEA) records what could fail, the consequences and the actions being tracked.

1. Add a component first. Open **FMEA → Add risk**. Select the component and describe one failure mode, its cause and its effect separately.
2. Choose a 1–5 or 1–10 scale. Define what each level means in the review team's notes. Use one scale for comparable records.
3. Enter whole-number scores. **Severity** increases with consequence. **Occurrence** increases with frequency. **Detection** increases as the failure becomes harder to detect.
4. Supply the rationale, mitigation and owner. Choose Open, In progress, Mitigated or Closed. Save the record.
5. Sort by **RPN** to group by scale and then sort by descending risk priority number. Filter by status to find remaining work. Use **Print** for the filtered view or **CSV** for its rows.

On a five-point scale, scores 4, 3 and 2 produce RPN 24. Leaving one blank produces an incomplete result. Status and mitigation text do not change the product. Document any rescoring explicitly. The app sets no acceptance threshold.

## Find, export or remove records

Use **Search records**, the available category or status filters and the sort control. Clear filters before exporting a complete list. CSV follows the filtered list. The [formal reports](05-flights-and-reports.md#reports) use saved project records.

If deletion is blocked, inspect dependencies first. A parent can still have children, a component may be used by a risk, asset or BOM line, and an asset may have service history. Reassign links where appropriate. Preserve historical records by exporting JSON before restructuring. Retiring an asset keeps its history available.
