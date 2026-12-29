import { expect, it } from "vitest";
import { empty, operations, rpn, tableCSV, type Risk } from "./operations";
import { create, decode, encode } from "./project";
import { flight, parseCSV, samples, reduceSeries } from "./telemetry";
const uuid = () => crypto.randomUUID();
const assembly = {
  id: uuid(),
  name: "A",
  mode: "Single" as const,
  design: "",
  notes: "",
};
const node = {
  id: uuid(),
  assembly: assembly.id,
  name: "N",
  parent: "",
  material: "",
  notes: "",
  relationship: "",
};
const risk: Risk = {
  id: uuid(),
  name: "R",
  component: node.id,
  scale: 5,
  severity: 3,
  occurrence: 2,
  detection: 4,
  rationale: "",
  mitigation: "",
  effect: "",
  cause: "",
  owner: "",
  status: "Open",
  notes: "",
};
const valid = {
  ...empty(),
  assembly: [assembly],
  component: [node],
  risk: [risk],
};
it("rejects orphaned links and component cycles", () => {
  expect(operations.safeParse(valid).success).toBe(true);
  for (const change of [
    { assembly: [] },
    { component: [] },
    { component: [{ ...node, parent: node.id }] },
    { component: [{ ...node, material: uuid() }] },
    { component: [node, node] },
  ])
    expect(operations.safeParse({ ...valid, ...change }).success).toBe(false);
});
it("requires complete scores and respects the scale", () => {
  expect(rpn(risk)).toBe(24);
  expect(rpn({ ...risk, detection: undefined })).toBeUndefined();
  for (const n of [0, 6, 1.5])
    expect(
      operations.safeParse({ ...valid, risk: [{ ...risk, severity: n }] })
        .success,
    ).toBe(false);
});
const data = flight.parse({
  ...parseCSV("t,v,aux\n0,-5,A\n500,,B\n1000,4,C"),
  name: "Test",
  source: "fixture",
  file: "data.csv",
  basis: "Launch",
  time: 0,
  unit: "ms",
  policy: "Gap",
  offset: -0.5,
  id: uuid(),
  channels: [{ name: "V", column: 1, kind: "Velocity", unit: "m/s" }],
});
it("preserves raw columns, gaps and alignment after transfer", () => {
  const p = {
    ...create("Test", "T1", "Author"),
    operations: { ...valid, flights: [data] },
  };
  const f = decode(encode(p)).operations!.flights[0];
  expect(f).toEqual(data);
  expect(samples(f, f.channels[0], 0, 0.5)).toEqual([
    { t: 0, y: null, i: 1 },
    { t: 0.5, y: 4, i: 2 },
  ]);
  expect(tableCSV([["-5", "=1+1"]])).toBe('"−5","\'=1+1"'.replace("−", "-"));
});
it("rejects invalid numbers, missing required values, duplicate mappings and unordered time", () => {
  for (const change of [
    { policy: "Reject" },
    { time: 1 },
    { channels: [] },
    {
      rows: [
        ["0", "1", ""],
        ["-1", "2", ""],
      ],
    },
    {
      rows: [
        ["0", "NaN", ""],
        ["1", "2", ""],
      ],
    },
  ])
    expect(flight.safeParse({ ...data, ...change }).success).toBe(false);
});
it("downsampling retains peaks and gaps without changing input", () => {
  const points = Array.from({ length: 5000 }, (_, i) => ({
    t: i,
    i,
    y: i === 1300 ? null : i === 222 ? 999 : 0,
  }));
  const reduced = reduceSeries(points);
  expect(reduced.length).toBeLessThan(5000);
  expect(reduced).toContain(points[222]);
  expect(reduced).toContain(points[1300]);
});
