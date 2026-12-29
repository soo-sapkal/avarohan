import { useState } from "react";
import { models, areas, modelRecord } from "./models";
import { reference, type Project } from "./project";
export function References({
  p,
  save,
  search,
}: {
  p: Project;
  save: (p: Project) => void;
  search: string;
}) {
  const [id, edit] = useState("");
  const list = p.references ?? [],
    current = list.find((r) => r.id === id);
  return (
    <div className="box refs">
      <div className="row">
        <h2>Project references</h2>
        <button type="button" className="pink" onClick={() => edit("new")}>
          Add reference
        </button>
      </div>
      <p>
        Record a coefficient for a specific canopy, area convention and
        operating conditions. Saved designs keep their own copy.
      </p>
      {id && (
        <form
          key={id}
          onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            const next = reference.parse({
              ...data,
              cd: Number(data.cd),
              id: current?.id ?? crypto.randomUUID(),
              revision: (current?.revision ?? 0) + 1,
            });
            save({
              ...p,
              references: [next, ...list.filter((r) => r.id !== id)],
            });
            edit("");
          }}
        >
          <section>
            <label>
              Canopy
              <select name="model" defaultValue={current?.model}>
                {models.map((m) => (
                  <option value={m} key={m}>
                    {modelRecord(m).name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Reference area
              <select name="area" defaultValue={current?.area ?? ""} required>
                <option value="">Select area</option>
                {areas.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <label>
              Coefficient
              <input
                name="cd"
                required
                type="number"
                step="any"
                defaultValue={current?.cd}
                onChange={(e) =>
                  e.target.setCustomValidity(
                    e.target.valueAsNumber > 0
                      ? ""
                      : "Enter a positive coefficient",
                  )
                }
              />
            </label>
          </section>
          <label>
            Source and applicability
            <input
              name="source"
              required
              pattern=".*\S.*"
              maxLength={400}
              defaultValue={current?.source}
            />
          </label>
          <div className="actions">
            <button type="submit" className="pink">
              Save reference
            </button>
            <button type="button" onClick={() => edit("")}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {list
        .filter((r) =>
          (modelRecord(r.model).name + " " + r.source)
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .map((r) => (
          <div className="row item" key={r.id}>
            <div>
              <b>
                {modelRecord(r.model).name} · Cd {r.cd} · {r.area} · R
                {r.revision}
              </b>
              <p>{r.source}</p>
            </div>
            <div className="actions">
              <button type="button" onClick={() => edit(r.id)}>
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    confirm(
                      "Remove this project reference? Saved designs retain their copies.",
                    )
                  ) {
                    save({
                      ...p,
                      references: list.filter((x) => x.id !== r.id),
                    });
                    edit("");
                  }
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
    </div>
  );
}
