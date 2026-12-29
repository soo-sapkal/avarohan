# 06 — Reports, materials, assets and flight analysis

## Formal reports
Generate recovery design report, parachute design report, manufacturing drawing package, BOM, FMEA, post-flight analysis, lifecycle summary and PDR/CDR/FRR documentation extracts. No experimental test report or dedicated verification checklist module. Report generation uses immutable project snapshots, not live mutable UI state.

Style: A4 by default, Times New Roman, black text, grayscale figures, white background, 11–12 pt body, 14–16 pt headings, consistent margins, numbered sections, figure/table captions, page numbers and revision table. Include project identifier, author, date, sources, assumptions and limitations. Use actual licensed Times New Roman font files supplied by the team where embedding is permitted; otherwise disclose a metrically compatible fallback such as Liberation Serif. Do not silently claim exact font compliance. Ensure searchable text, repeated table headers, sensible page breaks and no clipped figures. Optional signature fields are descriptive only, not digital approvals.

## Materials and inventory
Material records: ID, category, name, supplier, properties with units, source, notes and revision. Hardware records include manufacturer ratings as documented, not inferred. BOM references catalogue snapshots and records quantities and units. Asset records: serial, optional QR encoding the local asset ID, project association, manufacture date, design revision, location, status, service history and repair notes. No automatic serviceability verdict. QR must not imply a public cloud record exists.

## FMEA
Risk record fields: ID, assembly/component, failure mode, effect, cause, severity, occurrence, detectability, mitigation, owner, status and notes. Use a documented configurable scoring scale and calculate RPN only when all scores are present. Preserve score rationale. RPN is a prioritization aid, not a safety approval. Export grayscale risk tables.

## Flight analysis
Import CSV telemetry and simulation data through a column mapping wizard. Record source, units, time basis, missing-value policy and dataset ID. Show altitude/time, velocity/time, acceleration/time and user-defined channels when present; compare datasets with explicit alignment settings. Never infer absent channels without a documented method. Provide downsampling for visualization while preserving supported raw data in exports. Optional GPS trace visualization uses local coordinate plotting without external map requests. Export filtered CSV and report figures. No live control, tracking service or experimental testing workflow.
