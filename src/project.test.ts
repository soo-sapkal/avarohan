import { test, expect } from "vitest";
import { create, encode, decode, toSI } from "./project";
const project = create("Test", "T", "Author");
test("round trip preserves zero elevation and missing values", () => {
  project.rocketConfigurations = [
    {
      revision: "1",
      values: { "Launch elevation": 0, Diameter: toSI(100, "mm") },
      source: "",
    },
  ];
  expect(decode(encode(project))).toEqual(project);
  expect(toSI(100, "mm")).toBe(0.1);
});
test("reject unsupported, corrupt and oversized backups", () => {
  for (const value of [
    "{",
    " ".repeat(2000001),
    JSON.stringify({ ...JSON.parse(encode(project)), schemaVersion: 3 }),
    JSON.stringify({
      ...JSON.parse(encode(project)),
      project: { ...project, designs: [{}] },
    }),
  ])
    expect(() => decode(value)).toThrow();
});
test("reject invalid measurements", () =>
  expect(() =>
    encode({
      ...project,
      rocketConfigurations: [
        { revision: "1", values: { Length: -1 }, source: "" },
      ],
    }),
  ).toThrow());
