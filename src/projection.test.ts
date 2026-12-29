import { test, expect } from "vitest";
import { assess, inputs, type Inputs, type Model } from "./models";
import { solver } from "./descent";
import { projectionSolver } from "./projection";
import { encode, decode, revise } from "./project";
import { example } from "./reportFixture";
import { buildReport } from "./report";

const base: Inputs = {
  name: "Fixture",
  assembly: "Rocket",
  mode: "Single",
  count: 1,
  model: "flat",
  area: "Projected area",
  solver: projectionSolver,
  source: "Synthetic numerical test only",
  cd: 1,
  notes: "",
  material: "",
  mass: 2,
  density: 1,
  target: 4,
};
function solved(d: Inputs) {
  const r = assess(d);
  if (r.status !== "ok") throw Error(r.reason);
  return r.values;
}
const cases: [Model, number, number | undefined, number][] = [
  ["flat", 2, undefined, Math.PI],
  ["hemispherical", 4, undefined, 4 * Math.PI],
  ["cruciform", 3, 1, 5],
  ["toroidal", 4, 2, 3 * Math.PI],
  ["elliptical", 4, 2, 2 * Math.PI],
];
test.each(cases)(
  "%s independent projected geometry and reversal",
  (model, span, width, area) => {
    const v: Inputs = {
      ...base,
      model,
      confirmed: true,
      direction: "check",
      target: undefined,
    };
    const x = solved({ ...v, known: "dimensions", span, width });
    expect(x.area).toBeCloseTo(area, 12);
    expect(x.speed).toBeCloseTo(Math.sqrt(39.2266 / area), 12);
    expect(x.required).toBeUndefined();
    const byArea = solved({ ...v, known: "area", projected: area });
    expect(x.speed).toBeCloseTo(byArea.speed!, 12);
    if (width) expect(byArea.diameter).toBeUndefined();
    const reverse = solved({
      ...base,
      model,
      target: x.speed,
      confirmed: true,
      ratio: width ? (100 * width) / span : undefined,
    });
    expect(reverse.diameter).toBeCloseTo(span, 11);
    if (width) expect(reverse.secondary).toBeCloseTo(width, 11);
  },
);
test("independent OpenStax terminal velocity benchmark in check mode", () => {
  const r = solved({
    ...base,
    target: undefined,
    direction: "check",
    known: "area",
    density: 1.21,
    mass: 85,
    projected: 0.7,
  });
  expect(Math.round(r.speed!)).toBe(44);
});
test("opening units, absence and no inferred drag change", () => {
  const v: Inputs = {
    ...base,
    target: undefined,
    direction: "check",
    known: "dimensions",
    span: 2,
  };
  const plain = solved(v);
  expect(plain.hole).toBeUndefined();
  for (const [spill, opening] of [
    ["diameter", 0.2],
    ["percent", 10],
  ] as const) {
    const x = solved({ ...v, spill, opening, confirmed: true });
    expect(x.hole).toBeCloseTo(0.2);
    expect(x.holeArea).toBeCloseTo(0.01 * Math.PI, 12);
    expect(x.holePercent).toBeCloseTo(10);
    expect(x.speed).toEqual(plain.speed);
  }
});
test("require valid geometry, matching coefficient and unambiguous direction", () => {
  const v: Inputs = {
    ...base,
    target: undefined,
    direction: "check",
    known: "dimensions",
    span: 1,
    confirmed: true,
  };
  const bad: Partial<Inputs>[] = [
    { span: 0 },
    { span: 1e240 },
    { span: undefined },
    { target: 4 },
    { source: " " },
    { cd: undefined },
    { area: "Nominal area" },
    { model: "parafoil" },
    { model: "toroidal", width: 1 },
    { model: "toroidal", width: 0.3, spill: "percent", opening: 5 },
    { model: "cruciform", width: 1.1 },
    { model: "elliptical", width: 0.5, confirmed: false },
    { model: "elliptical", width: 0.5, spill: "diameter", opening: 0.5 },
    { spill: "percent", opening: 100 },
    { spill: "percent", opening: 0 },
    { spill: "diameter", opening: 1 },
    { spill: "diameter", opening: 0.2, confirmed: false },
    { spill: "diameter" },
    { known: "area", projected: 1 },
  ];
  for (const change of bad)
    expect(
      assess({ ...v, ...change }),
      JSON.stringify(change),
    ).not.toHaveProperty("values");
  expect(
    assess({ ...base, model: "cruciform", solver, confirmed: true }).status,
  ).toBe("unsupported");
  expect(inputs.safeParse({ ...base, gores: 1 }).success).toBe(false);
});
test("phase two fields and result labels survive JSON, history and report export", () => {
  const p = example();
  const check: Inputs = {
    ...base,
    target: undefined,
    direction: "check",
    known: "area",
    projected: Math.PI,
    spill: "percent",
    opening: 10,
    confirmed: true,
    lines: 6,
    hem: 4,
    reinforcement: "Training",
  };
  const q = decode(
    encode(revise(p, { ...p, designs: [{ ...p.designs[0], inputs: check }] })),
  );
  expect(q.history?.[0].before.designs[0].inputs).toEqual(p.designs[0].inputs);
  const doc = JSON.stringify(buildReport(q, "parachute"));
  expect(doc).toContain("Estimated descent speed");
  expect(doc).toContain("Opening area");
  expect(doc).toContain("Training");
  expect(doc).not.toContain("Required projected area");
});
