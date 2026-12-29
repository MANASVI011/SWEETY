import { Trend } from "./Trend";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Droplet,
  Sunrise,
  Coffee,
  Sun,
  Moon,
  Plus,
  Pencil,
  Trash2,
  LogOut,
  X,
  Activity,
} from "lucide-react";
import "./style.css";

const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];
const icons = [Sunrise, Coffee, Sun, Moon];
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
const display = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
type Entry = {
  id?: number;
  date: string;
  slot: number;
  value: number | string;
};
type Report = {
  start: string;
  end: string;
  count: number;
  min: number;
  max: number;
  avg: number;
  items: Entry[];
};
async function api(path: string, method = "GET", data = {}) {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: method === "GET" ? undefined : JSON.stringify(data),
  }).catch(() => {
    throw Error("Connection failed. Please try again.");
  });
  const body = await response.json();
  if (!response.ok) throw Error(body.error || "Please try again.");
  return body;
}
const brand = (
  <strong className="brand">
    <Droplet fill="currentColor" />
    Sweety
  </strong>
);
function App() {
  const [name, user] = useState<string | null>(null);
  const [signup, toggle] = useState(false);
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  useEffect(() => {
    api("auth/me")
      .then((u) => user(u.name))
      .catch((e) => {
        user("");
        if (e.message !== "Sign in to continue.") warn(e.message);
      });
  }, []);
  if (name === null) return <main>Loading…</main>;
  if (name)
    return (
      <Dashboard
        name={name}
        exit={() => {
          user("");
          toggle(false);
        }}
      />
    );
  return (
    <main className="auth">
      {brand}
      <form
        key={String(signup)}
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          warn("");
          try {
            user(
              (
                await api(
                  "auth/" + (signup ? "register" : "login"),
                  "POST",
                  Object.fromEntries(new FormData(e.currentTarget)),
                )
              ).name,
            );
          } catch (e: any) {
            warn(e.message);
          } finally {
            wait(false);
          }
        }}
      >
        <h1>{signup ? "Create account" : "Welcome back"}</h1>
        <p>
          {signup
            ? "Start your personal glucose log."
            : "Sign in to your glucose journal."}
        </p>
        {signup && (
          <label>
            Name
            <input name="name" required maxLength={80} />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            required
            minLength={signup ? 8 : 1}
            placeholder={signup ? "At least 8 characters" : ""}
          />
        </label>
        <div role="alert">{error}</div>
        <button disabled={busy}>{signup ? "Create account" : "Sign in"}</button>
        <button
          disabled={busy}
          className="plain"
          type="button"
          onClick={() => {
            toggle(!signup);
            warn("");
          }}
        >
          {signup ? "Already registered? Sign in" : "Create an account"}
        </button>
      </form>
    </main>
  );
}

function Dashboard({ name, exit }: { name: string; exit: () => void }) {
  const [day, date] = useState(today);
  const [type, tab] = useState("daily");
  const [report, show] = useState<Report>();
  const [revision, reload] = useState(0);
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [draft, edit] = useState<Entry>();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let active = true;
    show(undefined);
    warn("");
    if (day)
      api("reports?date=" + day + "&type=" + type)
        .then((r) => {
          if (active) show(r);
        })
        .catch((e) => {
          if (active) warn(e.message);
        });
    return () => {
      active = false;
    };
  }, [day, type, revision]);
  useEffect(() => {
    if (draft) dialog.current?.showModal();
  }, [draft]);
  async function perform(action: () => Promise<void>) {
    wait(true);
    warn("");
    try {
      await action();
    } catch (e: any) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const daily = type === "daily";
  const rows = daily
    ? slots.map(
        (_, slot) =>
          report?.items.find((i) => i.slot === slot) || {
            slot,
            date: day,
            value: "",
            id: undefined,
          },
      )
    : report?.items || [];
  const refresh = () => reload((n) => n + 1);
  return (
    <>
      <header>
        <section>
          {brand}
          <button
            className="plain"
            disabled={busy}
            onClick={() =>
              perform(async () => {
                await api("auth/logout", "POST");
                exit();
              })
            }
          >
            <LogOut />
            Sign out
          </button>
        </section>
      </header>
      <main>
        <section className="intro">
          <div>
            <p>Hello, {name}</p>
            <h1>Glucose journal</h1>
          </div>
          <input
            aria-label="Selected date"
            type="date"
            value={day}
            max={today()}
            onChange={(e) => date(e.target.value)}
          />
        </section>
        <nav>
          {["Daily", "Month to date", "Previous month"].map((title, n) => {
            const key = ["daily", "mtd", "monthly"][n];
            return (
              <button
                key={key}
                aria-pressed={type === key}
                onClick={() => tab(key)}
              >
                {title}
              </button>
            );
          })}
        </nav>
        {!draft && error && (
          <div role="alert">
            {error} <button onClick={refresh}>Retry</button>
          </div>
        )}
        {!day ? (
          <p>Choose a date.</p>
        ) : !report ? (
          !error && <p>Loading…</p>
        ) : (
          <>
            <article>
              <section>
                <b>
                  <Activity /> {display(report.start)}
                  {!daily && " – " + display(report.end)}
                </b>
                <small>mg/dl</small>
              </section>
              {report.count ? (
                <div className="stats">
                  {["Average", "Lowest", "Highest", "Readings"].map(
                    (label, i) => (
                      <div key={label}>
                        {label}
                        <strong>
                          {
                            [
                              report.avg.toFixed(1),
                              report.min,
                              report.max,
                              report.count,
                            ][i]
                          }
                        </strong>
                      </div>
                    ),
                  )}
                </div>
              ) : (
                <p>No readings for this {daily ? "day" : "period"} yet.</p>
              )}
            </article>
            {!daily && report.count > 0 && (
              <Trend items={report.items} end={report.end} />
            )}
            <section>
              <h2>{daily ? "Daily readings" : "Reading history"}</h2>
              <button
                disabled={busy}
                onClick={() => {
                  warn("");
                  edit({
                    slot: rows.find((r) => !r.id)?.slot ?? 0,
                    value: "",
                    date: day,
                  });
                }}
              >
                <Plus />
                Add reading
              </button>
            </section>
            <div className="list">
              {rows.map((r) => {
                const Icon = icons[r.slot],
                  label = slots[r.slot];
                return (
                  <section key={r.id || "s" + r.slot}>
                    <span className={"icon i" + r.slot}>
                      <Icon />
                    </span>
                    <div className="title">
                      {label}
                      {!daily && <small>{display(r.date)}</small>}
                    </div>
                    {r.id ? (
                      <>
                        <b>
                          {r.value} <small>mg/dl</small>
                        </b>
                        <button
                          className="plain"
                          disabled={busy}
                          aria-label={"Edit " + label}
                          onClick={() => {
                            warn("");
                            edit(r);
                          }}
                        >
                          <Pencil />
                        </button>
                        <button
                          className="plain"
                          disabled={busy}
                          aria-label={"Delete " + label}
                          onClick={() => {
                            if (
                              confirm(
                                "Delete " +
                                  label +
                                  " for " +
                                  display(r.date) +
                                  "?",
                              )
                            )
                              perform(async () => {
                                await api("readings/" + r.id, "DELETE");
                                refresh();
                              });
                          }}
                        >
                          <Trash2 />
                        </button>
                      </>
                    ) : (
                      <button
                        className="plain"
                        onClick={() => {
                          warn("");
                          edit(r);
                        }}
                      >
                        <Plus />
                        Add
                      </button>
                    )}
                  </section>
                );
              })}
            </div>
          </>
        )}
      </main>
      {draft && (
        <dialog
          ref={dialog}
          onCancel={(e) => {
            if (busy) e.preventDefault();
            else {
              edit(undefined);
              warn("");
            }
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const data = {
                date: String(f.get("date")),
                slot: Number(f.get("slot")),
                value: Number(f.get("value")),
              };
              perform(async () => {
                await api(
                  "readings" + (draft.id ? "/" + draft.id : ""),
                  draft.id ? "PATCH" : "POST",
                  data,
                );
                edit(undefined);
                tab("daily");
                date(data.date);
                refresh();
              });
            }}
          >
            <section>
              <h2>{draft.id ? "Edit" : "Add"} reading</h2>
              <button
                disabled={busy}
                type="button"
                className="plain"
                aria-label="Close"
                onClick={() => {
                  edit(undefined);
                  warn("");
                }}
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
            <div role="alert">{error}</div>
            <button disabled={busy}>Save reading</button>
          </form>
        </dialog>
      )}
    </>
  );
}
createRoot(document.querySelector("#root")!).render(<App />);
