import Papa from "papaparse";
import { z } from "zod";
const label = z.string().trim().min(1).max(120);
const index = z.int().nonnegative();
export const kinds = [
  "Altitude",
  "Velocity",
  "Acceleration",
  "Custom",
] as const;
export const channel = z.strictObject({
  column: index,
  name: label,
  unit: label,
  kind: z.enum(kinds),
});
export type Channel = z.infer<typeof channel>;
export function numeric(s: string | undefined) {
  if (!s || !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s.trim()))
    return null;
  const n = Number(s);
  return Number.isFinite(n) && Math.abs(n) < 1e100 ? n : null;
}
export const flight = z
  .strictObject({
    id: z.uuid(),
    name: label,
    source: label,
    file: z.string().min(1).max(255),
    basis: label,
    time: index,
    unit: z.enum(["s", "ms"]),
    policy: z.enum(["Gap", "Reject"]),
    headers: z.array(label).min(2).max(60),
    rows: z
      .array(z.array(z.string().max(128)).max(60))
      .min(2)
      .max(30000),
    channels: z.array(channel).min(1).max(12),
    offset: z.number().min(-1e9).max(1e9),
  })
  .superRefine((f, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (
      new Set([f.time, ...f.channels.map((c) => c.column)]).size !==
        f.channels.length + 1 ||
      f.channels.some((c) => c.column >= f.headers.length) ||
      new Set(f.channels.map((c) => c.name)).size !== f.channels.length
    )
      return fail("Use distinct columns and channel names.");
    let prev = -Infinity;
    const counts = f.channels.map(() => 0);
    for (const [i, row] of f.rows.entries()) {
      const t = numeric(row[f.time]);
      if (t === null || t < prev || row.length !== f.headers.length)
        return fail(
          "Check time order and column count at data row " + (i + 1) + ".",
        );
      prev = t;
      for (const [j, c] of f.channels.entries()) {
        if (numeric(row[c.column]) !== null) counts[j]++;
        else if (f.policy === "Reject" || row[c.column]?.trim())
          return fail(
            "Missing or invalid " + c.name + " at data row " + (i + 1) + ".",
          );
      }
    }
    if (counts.some((n) => n < 2))
      fail("Each channel needs at least two measurements.");
  });
export type Flight = z.infer<typeof flight>;
export function parseCSV(raw: string) {
  if (raw.length > 1200000) throw Error("CSV exceeds 1.2 MB.");
  const result = Papa.parse<string[]>(raw, {
    delimiter: ",",
    skipEmptyLines: "greedy",
    preview: 30002,
  });
  if (
    result.errors.length ||
    result.data.length < 3 ||
    result.data.length > 30001
  )
    throw Error("Use a header and 2–30,000 comma-separated rows.");
  const [header, ...rows] = result.data;
  if (header.length < 2 || header.length > 60 || header.some((h) => !h.trim()))
    throw Error("Use 2–60 named columns.");
  return { headers: header.map((h) => h.trim()), rows };
}
export type Sample = { t: number; y: number | null; i: number };
export function samples(
  f: Flight,
  c: Channel,
  lo = -Infinity,
  hi = Infinity,
): Sample[] {
  const out: Sample[] = [];
  f.rows.forEach((row, i) => {
    const t = Number(row[f.time]) / (f.unit === "ms" ? 1000 : 1) + f.offset;
    if (t >= lo && t <= hi) out.push({ t, y: numeric(row[c.column]), i });
  });
  return out;
}
// Preserve local peaks and split paths at missing data.
export function reduceSeries(rows: Sample[]) {
  const stride = Math.ceil(rows.length / 400);
  if (stride <= 1) return rows;
  const out: Sample[] = [];
  for (let i = 0; i < rows.length; i += stride) {
    const chunk = rows.slice(i, i + stride);
    if (chunk.some((r) => r.y === null)) {
      out.push(...chunk);
      continue;
    }
    const min = chunk.reduce((a, b) => (a.y! < b.y! ? a : b)),
      max = chunk.reduce((a, b) => (a.y! > b.y! ? a : b));
    out.push(
      ...[...new Set([chunk[0], min, max, chunk[chunk.length - 1]])].sort(
        (a, b) => a.i - b.i,
      ),
    );
  }
  return out;
}
