import { useState } from "react";
import { X, Check, Droplet } from "lucide-react";
import {
  today,
  slots,
  validValue,
  rangeError,
  missingError,
} from "../shared/readings";
export type Entry = {
  id?: number;
  date: string;
  slot: number;
  value: number | string;
};
type Props = {
  draft: Entry;
  busy: boolean;
  error: string;
  close: () => void;
  save: (data: Entry) => void;
};
export function ReadingForm({ draft, busy, error, close, save }: Props) {
  const [problem, setProblem] = useState("");
  return (
    <form
      noValidate
      onChange={() => setProblem("")}
      onSubmit={(e) => {
        e.preventDefault();
        const fields = new FormData(e.currentTarget);
        const date = String(fields.get("date"));
        const raw = String(fields.get("value"));
        const value = Number(raw);
        const message = !date
          ? "Choose a date."
          : date > today()
            ? "Date cannot be in the future."
            : !raw
              ? missingError
              : !validValue(value)
                ? rangeError
                : "";
        setProblem(message);
        if (message) {
          const name = !date || date > today() ? "date" : "value";
          e.currentTarget
            .querySelector<HTMLInputElement>("input[name=" + name + "]")
            ?.focus();
          return;
        }
        save({ date, value, slot: Number(fields.get("slot")) });
      }}
    >
      <section>
        <h2 id="reading-title">
          <Droplet />
          {draft.id ? "Edit" : "Add"} reading
        </h2>
        <button
          disabled={busy}
          type="button"
          className="plain"
          aria-label="Close"
          onClick={close}
        >
          <X />
        </button>
      </section>
      <label>
        Date
        <input
          name="date"
          required
          type="date"
          max={today()}
          defaultValue={draft.date}
        />
      </label>
      <label>
        Time slot
        <select name="slot" defaultValue={draft.slot}>
          {slots.map((s, i) => (
            <option key={s} value={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label>
        Glucose (mg/dl)
        <input
          name="value"
          required
          type="number"
          min="40"
          max="600"
          step="1"
          placeholder="40–600"
          defaultValue={draft.value}
        />
      </label>
      <div role="alert">{problem || error}</div>
      <button disabled={busy}>
        <Check />
        {busy ? "Saving…" : "Save reading"}
      </button>
    </form>
  );
}
