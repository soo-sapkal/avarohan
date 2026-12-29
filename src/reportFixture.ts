import { create } from "./project";
import { initial } from "./pattern";
import { empty } from "./operations";
import { solver } from "./descent";
export function example() {
  const p = create("Kestrel · Documentation fixture", "TAR-EX", "TARSR", true),
    id = () => crypto.randomUUID();
  const rocket = {
    revision: "A",
    values: { Length: 1.2, "Recovery mass": 2.5 },
    source: "Synthetic example. No flight data.",
  };
  p.rocketConfigurations = [rocket];
  p.designs = [
    {
      id: id(),
      rocket,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      revision: 1,
      catalogueVersion: 1,
      inputs: {
        model: "flat",
        name: "Illustrative main",
        mode: "Single",
        assembly: "Rocket",
        area: "Projected area",
        source: "Synthetic arithmetic fixture only",
        mass: 2.5,
        count: 1,
        target: 5,
        cd: 1,
        density: 1.2,
        solver,
        candidate: 1.5,
        material: "Ripstop nylon",
        gsm: 76,
        cut: 2,
        notes: "Illustrative inputs only.",
      },
    },
  ];
  p.pattern = initial();
  const o = empty(),
    assembly = id(),
    component = id(),
    asset = id();
  o.assembly.push({
    id: assembly,
    name: "Main assembly",
    mass: 2.5,
    mode: "Single",
    notes: "",
    design: "Illustrative main R1",
  });
  o.component.push({
    id: component,
    name: "Canopy",
    parent: "",
    material: "",
    assembly,
    relationship: "",
    notes: "",
  });
  o.asset.push({
    id: asset,
    component,
    serial: "EX-01",
    name: "Sample canopy",
    manufactured: "",
    location: "Lab",
    status: "Stored",
    assigned: "",
    design: "R1",
    notes: "",
  });
  o.service.push({
    id: id(),
    asset,
    date: "2026-01-01",
    name: "Inventory entry",
    repair: "",
    notes: "",
  });
  o.risk.push({
    id: id(),
    component,
    name: "Incomplete record",
    effect: "Ambiguous revision",
    cause: "Missing label",
    scale: 5,
    severity: 2,
    detection: 3,
    occurrence: 2,
    rationale: "Illustrative scoring only",
    owner: "Team",
    status: "Open",
    mitigation: "Record revision",
    notes: "",
  });
  o.material.push({
    id: id(),
    revision: 1,
    name: "Ripstop nylon",
    category: "Fabric",
    supplier: "",
    source: "Team example",
    property: "Areal density",
    value: 76,
    unit: "g/m²",
    rating: "",
    notes: "",
  });
  for (let i = 1; i <= 38; i++)
    o.bom.push({
      id: id(),
      component,
      snapshot: o.material[0],
      quantity: i,
      unit: "m²",
      notes: "Example row " + i,
    });
  o.flights.push({
    id: id(),
    name: "Synthetic trace",
    file: "fixture.csv",
    source: "Generated test values",
    time: 0,
    basis: "Example origin",
    unit: "s",
    offset: 0,
    headers: ["time", "altitude"],
    channels: [{ kind: "Altitude", name: "Altitude", unit: "m", column: 1 }],
    policy: "Gap",
    rows: Array.from({ length: 51 }, (_, i) => [
      String(i),
      String(i * (50 - i)),
    ]),
  });
  p.operations = o;
  return p;
}
