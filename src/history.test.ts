import { test, expect } from "vitest";
import { decode, encode, revise } from "./project";
import { example } from "./reportFixture";
import { initial } from "./pattern";

test("legacy migration keeps original records and only journals changed designs", () => {
  const original = example();
  expect(JSON.parse(encode(original)).schemaVersion).toBe(2);
  const [main] = original.designs;
  const payload = {
    ...main,
    id: crypto.randomUUID(),
    inputs: { ...main.inputs, name: "Payload", mass: 0.25 },
  };
  const pair = revise(original, { ...original, designs: [payload, main] });
  expect(pair.history?.[0].designIds).toEqual([payload.id]);
  expect(pair.history?.[0].before.designs).toEqual([]);
  const saved = revise(pair, {
    ...pair,
    designs: [{ ...payload, inputs: { ...payload.inputs, mass: 0.5 } }, main],
  });
  const exportText = encode(saved);
  expect(JSON.parse(exportText).schemaVersion).toBe(3);
  const read = decode(exportText);
  expect(read.history?.[1].before.designs).toEqual([payload]);
  expect(read.designs[1]).toEqual(main);
  expect(read.operations).toEqual(original.operations);
  expect(read.pattern).toEqual(original.pattern);
  expect(revise(read, read)).toBe(read);
  expect(exportText.match(/"flights"/g)).toHaveLength(1);
});
test("preserve deleted design, rocket snapshot and project name in JSON", () => {
  const p = example();
  const q = revise(p, {
    ...p,
    designs: [],
    rocketConfigurations: [],
    name: "Renamed",
  });
  expect(decode(encode(q)).history?.[0].before).toEqual({
    order: p.designs.map((d) => d.id),
    name: p.name,
    updatedAt: p.updatedAt,
    designs: p.designs,
    rocketConfigurations: p.rocketConfigurations,
  });
});
test("project drawing and parachute drawings round trip separately", () => {
  const p = example(),
    id = p.designs[0].id;
  const next = { ...p, drawings: { [id]: { ...initial(), file: "main" } } };
  expect(decode(encode(next))).toEqual(next);
});
