# 03 — Engineering workspaces

## Rocket configuration
Fields: project identifier, configuration revision, rocket length and diameter, liftoff/burnout/recovery mass, section IDs and masses, compartment dimensions, expected apogee, launch elevation, environmental assumptions and source notes. Support separate assemblies for rocket and payload. Validate numeric values, units and section references; do not assume all masses are interchangeable. OpenRocket import is optional and version-aware; preview mapped fields and require explicit confirmation. Preserve unknown fields as source metadata or report them as unsupported.

## Canopy catalogue
Catalogue entries for hemispherical, flat circular, cruciform, toroidal, ring-slot, elliptical, conical, parafoil and ribbon types. Each record includes ID, name, description, reference-area convention, coefficient range where sourced, source title/URL, applicability, uncertainty, model availability and version. Do not populate unverified numeric defaults. A custom coefficient requires an explicit reference-area convention and provenance note. Catalogue-only types remain selectable for documentation but cannot produce unsupported geometry or calculations.

## Design workspace
Inputs include linked rocket configuration and assembly, canopy model, recovery mass, environmental assumptions, target descent characteristics, coefficient source, material selection and model-specific geometry fields. Model registry declares required fields, units, valid domain, outputs and limitations. Outputs may include reference area, canopy dimensions, descent estimates, fabric estimates, packing estimates and other quantities only where supported by a reviewed model. Distinguish estimates from measurements. Show source references, model version, input snapshot, rounding and warnings. No fabricated outputs for unsupported geometries.

Implementation sequence: establish typed interfaces, unit conversion and reference records; implement each engineering model against independently reviewed references; add benchmark fixtures; expose it in the UI only after model-specific tests pass. The specification deliberately does not supply unverified aerodynamic constants or geometry equations. Obtain domain-reviewed model definitions before implementation of numerical solvers.

## Pattern workspace contract
Use a model-specific geometry provider, not a generic gore approximation for all canopy types. Output a canonical vector drawing with millimetre coordinates, named panels, closed contours, optional seam/cut boundaries, annotation anchors and bounding boxes. Some geometries use panels other than gores. If a provider is unavailable, allow importing a reviewed vector drawing for documentation/printing rather than inventing a pattern. Keep source geometry and user annotations separate. A 3D preview is illustrative unless explicitly validated against the geometry provider.

## Architecture workspace
Represent recovery assemblies as a graph of named components and relationships. Support single, dual, independent payload and multi-component recovery configurations as descriptive diagrams. Store component IDs, assembly IDs and notes; detect orphan references and missing metadata. No automated deployment-control or flight certification logic.
