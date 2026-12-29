import { test, expect } from "vitest";
import { assess, inputs, models, type Inputs } from "./models";
import { create, encode, decode, stale, type Design } from "./project";
const v: Inputs = {
  model: "flat",
  name: "Test",
  mass: 1,
  target: 1,
  density: 1,
  assembly: "Payload",
  notes: "",
  material: "",
  source: "Fixture only",
  cd: 1,
  area: "Projected area",
};
test("legacy records never enable estimates automatically", () => {
  for (const model of models)
    expect(assess({ ...v, model })).toMatchObject({
      status: "unsupported",
      outputs: [],
    });
});
test("requires source and convention for Cd, rejects missing or invalid measurements for analysis", () => {
  for (const change of [
    { source: " " },
    { area: undefined },
    { density: 0 },
    { target: -1 },
    { mass: Infinity },
  ])
    expect(inputs.safeParse({ ...v, ...change }).success).toBe(false);
  expect(
    assess({ ...v, solver, mode: "Single", count: 1, mass: undefined }).status,
  ).toBe("invalid");
});
test("migration, snapshot integrity and revision checks", () => {
  const p = create("Project", "ID", "Test");
  const legacy = JSON.parse(encode(p));
  legacy.schemaVersion = 1;
  delete legacy.project.designs;
  expect(decode(JSON.stringify(legacy))).toEqual(p);
  const rocket = { values: { Length: 1 }, source: "", revision: "A" };
  const design: Design = {
    inputs: v,
    id: crypto.randomUUID(),
    rocket,
    revision: 1,
    catalogueVersion: 1,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
  p.designs.push(design);
  expect(() => encode(p)).toThrow();
  p.rocketConfigurations.push(rocket);
  expect(decode(encode(p))).toEqual(p);
  expect(stale(design, rocket)).toBe(false);
  expect(stale(design, { ...rocket, values: { Length: 2 } })).toBe(true);
  expect(stale(design, { ...rocket, revision: "B" })).toBe(true);
  p.designs.push(design);
  expect(() => encode(p)).toThrow();
});
import { estimate } from "./fabric";
test("76 gsm fabric mass and optional components", () => {
  expect(estimate({ gsm: 76, cut: 2 })).toEqual({
    cloth: 152,
    total: undefined,
  });
  expect(estimate({ gsm: 76, cut: 2, extras: 30 }).total).toBe(182);
  expect(estimate({ gsm: 76, cut: 2, extras: 0 }).total).toBe(152);
  expect(estimate({ gsm: 76 })).toEqual({});
});
import { steady, solver } from "./descent";
test("OpenStax College Physics 2e 5.23 independent terminal-speed benchmark", () => {
  const result = steady(85, 1.21, 1, 44, 0.7)!;
  expect(Math.round(result.speed!)).toBe(44);
  // The text rounds speed to whole m/s. Invert with the unrounded value.
  expect(steady(85, 1.21, 1, result.speed!)?.required).toBeCloseTo(0.7, 10);
});
test("single circular projection, inversion, and domain gates", () => {
  const d: Inputs = { ...v, solver, mode: "Single", count: 1, candidate: 1 };
  const r = assess(d);
  if (r.status !== "ok") throw Error("Expected estimate");
  expect(r.values.required).toBeCloseTo(19.6133, 8);
  expect(r.values.diameter).toBeCloseTo(4.9973, 3);
  expect(steady(1, 1, 1, 1, r.values.required)?.speed).toBeCloseTo(1);
  for (const change of [
    { model: "parafoil" },
    { mode: "Dual" },
    { count: 2 },
    { area: "Nominal area" },
    { source: " " },
    { mass: 0 },
    { cd: Infinity },
    { density: undefined },
    { target: 1e300 },
    { candidate: -1 },
  ])
    expect(assess({ ...d, ...change } as Inputs)).not.toHaveProperty("values");
});
