import { test, expect } from "vitest";
import { previewShape, surface } from "./canopyShape";
import { example } from "./reportFixture";
import { encode, decode } from "./project";
import { priority, projectionSolver } from "./projection";
import {
  initial,
  practice,
  drawing,
  layers,
  spec,
  type Panel,
} from "./pattern";
import { cloth } from "./cloth";
import { svg, dxf } from "./patternFiles";
import { checklistPdf } from "./patternPdf";
import { PDFDocument } from "pdf-lib";
const data = example().designs[0].inputs;
test.each(priority)(
  "%s scene matches the entered opening and boundary",
  (model) => {
    const dual =
      model === "elliptical" || model === "cruciform" || model === "toroidal";
    const s = previewShape({
      ...data,
      model,
      direction: "check",
      known: "dimensions",
      span: 2,
      width: dual ? 1 : undefined,
      target: undefined,
      candidate: undefined,
      solver: projectionSolver,
      confirmed: true,
      spill: model === "toroidal" ? undefined : "percent",
      opening: model === "toroidal" ? undefined : 20,
    });
    expect(surface(s, 0, 1)[0]).toBeCloseTo(1);
    expect(surface(s, Math.PI / 2, 1)[2]).toBeCloseTo(
      model === "elliptical" ? 0.5 : 1,
    );
    expect(s.opening).toBeCloseTo(
      model === "toroidal" ? 0.5 : dual ? 0.1 : 0.2,
    );
    for (const a of [0, Math.PI / 4, Math.PI / 2, Math.PI]) {
      const [x, , z] = surface(s, a, 0);
      expect(Math.hypot(x, z)).toBeCloseTo(s.opening);
    }
  },
);
test("colour and layout changes survive a JSON transfer", () => {
  const p = example();
  p.designs[0].inputs = {
    ...data,
    colors: { 1: "#123456" },
    gores: 10,
    lines: 9,
  };
  p.pattern = { ...initial(), panels: [disk] };
  const q = decode(encode(p));
  const s = previewShape(q.designs[0].inputs);
  expect(s.colors[1]).toBe("#123456");
  expect(s.lines).toBe(9);
  expect(q.pattern?.panels[0]).toEqual(disk);
  expect(previewShape(data, true).span).toBeUndefined();
});
const disk: Panel = {
  ...practice(),
  kind: "Flat circular",
  width: 180,
  height: 180,
  opening: 40,
  roll: 415,
  quantity: 5,
};
test("flat disk cutout, cloth consumption, limits and vector exports", () => {
  const d = drawing(disk, layers);
  expect(d.marks.filter((m) => m.layer === "Cut").map((m) => m.radius)).toEqual(
    [100, 20],
  );
  expect(svg(d, disk)).toContain('r="20"');
  expect(dxf(d).match(/CIRCLE/g)).toHaveLength(3);
  expect(cloth(disk)).toMatchObject({
    rows: 3,
    across: 2,
    length: 600,
    used: 0.249,
  });
  expect(cloth(disk)?.cut).toBeCloseTo(Math.PI * 0.048);
  expect(
    spec.safeParse({ ...initial(), panels: [{ ...disk, opening: 181 }] })
      .success,
  ).toBe(false);
  expect(cloth({ ...disk, roll: 160 })?.across).toBe(0);
});
test("checklist produces a printable page", async () => {
  const doc = await PDFDocument.load(await checklistPdf(disk));
  expect(doc.getPageCount()).toBe(1);
  expect(doc.getPage(0).getWidth()).toBeCloseTo((210 * 72) / 25.4);
});
