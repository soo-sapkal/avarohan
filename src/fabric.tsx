import type { Operations } from "./operations";
import type { Inputs } from "./models";
export const fabrics = [
  ["Ripstop nylon", 76, "TARSR · previously used, finish unspecified"],
  ["Ripstop nylon", 40, "extremtextil 71020 · 20 denier, downproof"],
  ["Ripstop nylon", 70, "extremtextil 73089 · Easy Sail 70, PU coated"],
  ["Ripstop polyester", 70, "extremtextil 70278 · PU coated"],
] as const;
export function estimate(v: Partial<Inputs>) {
  const { gsm, cut, extras } = v;
  if (!gsm || !cut || gsm <= 0 || cut <= 0) return {};
  const cloth = gsm * cut;
  if (!Number.isFinite(cloth) || cloth === 0) return {};
  const total = extras === undefined ? undefined : cloth + extras;
  return {
    cloth,
    total:
      extras !== undefined && extras >= 0 && Number.isFinite(total)
        ? total
        : undefined,
  };
}
export function Fabric({
  materials = [],
  v,
  patch,
}: {
  materials?: Operations["material"];
  v: Inputs;
  patch: (p: Partial<Inputs>) => void;
}) {
  const { cloth, total } = estimate(v);
  const options = [
    ...fabrics,
    ...materials
      .filter(
        (m) =>
          m.category === "Fabric" &&
          m.value !== undefined &&
          m.value > 0 &&
          ["gsm", "g/m²", "g/m2"].includes(m.unit.toLowerCase()),
      )
      .map(
        (m) =>
          [
            m.name,
            m.value!,
            m.id + " · R" + m.revision + " · " + m.source,
          ] as const,
      ),
  ];
  const index = options.findIndex(
    ([name, gsm, info]) =>
      name === v.material && gsm === v.gsm && info === v.fabricSource,
  );
  function field(key: "gsm" | "cut" | "extras", label: string) {
    return (
      <label>
        {label}
        <input
          type="number"
          step="any"
          value={v[key] ?? ""}
          onChange={(e) =>
            patch({
              [key]: e.target.value === "" ? undefined : e.target.valueAsNumber,
              ...(key === "gsm" ? { fabricSource: undefined } : {}),
            })
          }
        />
        {v[key] !== undefined &&
          (key === "extras" ? v[key]! < 0 : v[key]! <= 0) && (
            <span className="bad">Check the value.</span>
          )}
      </label>
    );
  }
  return (
    <div className="box fabric">
      <small>
        <i />
        Parachute mass
      </small>
      <label>
        Fabric
        <select
          value={index}
          onChange={(e) => {
            const row = options[Number(e.target.value)];
            patch({
              material: row?.[0] ?? "",
              gsm: row?.[1],
              fabricSource: row?.[2],
            });
          }}
        >
          <option value="-1">Custom fabric</option>
          {options.map(([name, gsm], i) => (
            <option key={i} value={i}>
              {i >= fabrics.length ? "Project · " : ""}
              {name} · {gsm} gsm
            </option>
          ))}
        </select>
      </label>
      {index < 0 ? (
        <>
          <label>
            Material
            <input
              maxLength={100}
              value={v.material}
              onChange={(e) => patch({ material: e.target.value })}
            />
          </label>
          <label>
            Fabric source
            <input
              maxLength={200}
              value={v.fabricSource ?? ""}
              onChange={(e) => patch({ fabricSource: e.target.value })}
            />
          </label>
        </>
      ) : (
        <p>{v.fabricSource}</p>
      )}
      {field("gsm", "Areal density (g/m²)")}
      {field("cut", "Cut fabric per canopy (m²)")}
      <p>
        Include seams and hems. Use actual cloth area, independent of drag area.
      </p>
      {field("extras", "Other parts per canopy (g)")}
      <p>
        Include lines, tape, thread and attachments. Leave blank if unknown.
      </p>
      <output aria-live="polite">
        <b>
          Fabric ·{" "}
          {cloth === undefined ? "—" : Number(cloth.toPrecision(6)) + " g"}
        </b>
        <br />
        Assembled estimate ·{" "}
        {total === undefined ? "—" : Number(total.toPrecision(6)) + " g"}
      </output>
    </div>
  );
}
