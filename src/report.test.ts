import { test, expect } from "vitest";
import { buildReport, reports, type Report } from "./report";
import { example } from "./reportFixture";
import { decode, encode } from "./project";
test("all report sections reproduce from saved data", () => {
  const p = example(),
    q = decode(encode(p));
  for (const type of Object.keys(reports) as Report[]) {
    const doc = buildReport(q, type);
    expect(doc.empty).toBe(false);
    expect(doc).toEqual(buildReport(p, type));
  }
});
test("changed configuration suppresses stale estimates and drawing sets", () => {
  const p = decode(encode(example()));
  p.pattern!.design = p.designs[0].id + "@1";
  p.rocketConfigurations[0].revision = "B";
  const draft = JSON.stringify(buildReport(p, "parachute"));
  expect(draft).toContain("Stale design");
  expect(draft).not.toContain("Required projected area");
  expect(() => buildReport(p, "manufacturing")).toThrow(/stale/);
});
