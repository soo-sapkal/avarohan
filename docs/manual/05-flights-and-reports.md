# 5 · Flight analysis and technical reports

[Manual](README.md) · [Time and statistics](06-formulas.md#flight-data) · [Troubleshooting](07-storage-and-troubleshooting.md)

## Flight analysis

Use this workspace for recorded telemetry or exported simulation samples. For one summary row that populates rocket fields, use the [rocket mapper](02-rocket-and-parachutes.md#map-one-simulation-row). Neither workflow runs a simulator or connects to a live instrument.

### Import the practice flight

Download [flight.csv](examples/flight.csv). The five invented samples include a blank vertical velocity at 2 seconds and a text column.

1. Open **Flight analysis**, select the CSV and choose **Header line** 1. If there is a preamble in your file, point to the actual header line.
2. Enter a dataset name such as `Practice A`, source `Synthetic exercise` and time basis `Exercise start`. The basis describes the clock's zero event.
3. Select `time_ms` as the time column, unit **ms**. Set missing measurements to **Leave gaps**.
4. Map `height_m` as **Altitude**, name `Height`, unit `m`. Map `vertical_mps` as **Velocity**, name `Vertical`, unit `m/s`. Leave `event` on **Skip / time**.
5. Select **Import dataset**. Choose Height to see a maximum of 10 m at 2 s. Choose Vertical to see the gap. **Reject file** would reject this example because a mapped measurement is blank.

A mapped channel needs at least two numeric readings. Time must be present and nondecreasing. Every row must match the header width. Use decimal points and put units in the mapping instead of the data cells. A nonempty entry such as `N/A` is invalid under either missing-data policy. A negative velocity is valid here because the channel preserves its recorded sign.

### Align and compare

1. Import [comparison.csv](examples/comparison.csv) as `Practice B`. Set time to `time_s` in seconds and map `height_m` to Altitude in m. Record its time basis as `Exercise clock, starts at 1 s`.
2. Select Practice A as primary, channel Height. Choose Practice B under **Compare with**. The type and unit must match. For Custom, the channel name must match too. Verify the same datum, sign and physical meaning yourself.
3. Expand **Time alignment**. Leave A at 0 and enter `-1` second for B. Choose **Apply offset** for B. The peaks now occur together at aligned time 2 s, at 10 and 9 m respectively. Each offset is saved per dataset.
4. Hover to inspect nearby readings. Enter **From (s)** `1` and **To (s)** `3`. Both endpoints count. Compare the three primary rows with source times 1000, 2000 and 3000 ms.
5. Export the current chart with **Figure SVG** and the primary rows with **Filtered CSV**. Clear the time fields to return to the full series. Set the offset back to zero and apply it to restore the original alignment.

| Output | Time basis | Scope |
|---|---|---|
| Figure SVG | Aligned seconds | Current plot, selected channels and visible range. Long series may be reduced. |
| Filtered CSV | Original units and values | Selected primary rows and all source columns, including skipped columns. Formula-like text may be escaped for spreadsheets. |
| Post-flight analysis PDF | Saved offsets, aligned seconds in plots | Every saved dataset and mapped channel, full-range statistics, individual plots |
| Project JSON | Raw parsed cells and saved mapping | Dataset names, sources, file names, channel units, time bases, gap policies and offsets |

Retain the original files. Preambles, original quoting and blank lines are not part of the saved data. The post-flight PDF does not reproduce a temporary two-dataset overlay. Save the figure separately if you want that comparison.

## Reports

### Generate a document

1. Save all contributing records. Confirm the active project, author, revision and notes. Notes can appear in the PDF.
2. Open **Reports** and select a document. Expand its numbered outline. Check warnings about missing inputs, sample data or stale designs. If all relevant sections are empty, add a source record before downloading.
3. Choose **Download PDF**. Export runs locally on a snapshot. **Cancel export** stops a running job. After changing records, start a new download.
4. Open the PDF. Check the document control table, dates, source revisions, warnings, units and figures. A dash can mean information was missing. Partial documents may still be downloadable.

### Which report should I choose?

| Report title | Saved material included | Check before sharing |
|---|---|---|
| Recovery design report | Rocket, assemblies and components, designs, risks | Are all roles and descending masses represented? |
| Parachute design report | Saved designs, inputs, references, mass estimates and eligible descent results | Are the assumptions, Cd convention and linked rocket current? |
| Manufacturing drawing package | Drawing register and tiled panel appendices | Are panel revisions, layers, paper and scale correct? |
| Bill of materials | Quantities, units, component links and item snapshots | Are older item revisions intentional? |
| Failure modes and effects analysis | Risk records, scores, actions and ownership | Are incomplete scores or mixed scales explained? |
| Post-flight analysis | Per-channel plots, minima, maxima and missing counts | Do source, time basis, offset and units match the records? |
| Asset lifecycle summary | Assets, assignments and service records | Do status and most recent service agree? |
| Preliminary design review (PDR) | Rocket, architecture and risks | Is the proposed configuration clear? |
| Critical design review (CDR) | Architecture, designs, BOM and risks | Are design revisions and specifications consistent? |
| Flight readiness review (FRR) | Architecture, assets and risks | Have open actions and hardware assignments been reviewed? |

The review PDFs collate saved evidence. They do not assign approval, issue a readiness verdict or sign off a flight.

### Layout and drawing exceptions

Report bodies use grayscale A4 pages, repeated table headers and the project update date in UTC. The embedded Tinos font is a Times New Roman fallback. Unsupported characters outside the bundled Latin subset appear as Unicode codes such as `[U+XXXX]`. Inspect unusual symbols and identifiers before distribution.

The drawing appendix uses Pattern studio paper settings with overview, registration marks, numbering and calibration enabled. Keep the reduced overview separate from the actual tiles. Follow the [print check](03-patterns-and-printing.md#check-a-tiled-print). Use individual panel exports if the combined package exceeds 250 sheets. Report bodies are limited to 500 pages.
