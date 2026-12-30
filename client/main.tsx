import { api } from "./api";
import { History } from "./History";
import { DeleteDialog } from "./DeleteDialog";
import { ReadingForm, type Entry } from "./ReadingForm";
import { slots, today } from "../shared/readings";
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
  Activity,
} from "lucide-react";
import "./style.css";

const icons = [Sunrise, Coffee, Sun, Moon];
const display = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
type Report = {
  start: string;
  end: string;
  count: number;
  min: number;
  max: number;
  avg: number;
  items: Entry[];
};
const demoNotice = import.meta.env.SHARED_API ? (
  <p className="demo-note">
    Shared demo. Changes here also appear on the live site. Use fictional data
    only.
  </p>
) : (
  import.meta.env.PROD && (
    <p className="demo-note">
      Demo only. Use fictional names, emails and readings.
    </p>
  )
);
const brand = (
  <strong className="brand">
    <Droplet fill="currentColor" />
    Sweety
  </strong>
);
function App() {
  const [name, user] = useState<string | null>(null);
  const [visible, reveal] = useState(false);
  const [signup, toggle] = useState(false);
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  useEffect(() => {
    const expired = () => {
      user("");
      toggle(false);
      reveal(false);
      warn("Your session expired. Sign in again.");
    };
    window.addEventListener("session-expired", expired);
    api("auth/me")
      .then((u) => user(u.name))
      .catch((e) => {
        user("");
        if (e.message !== "Sign in to continue.") warn(e.message);
      });
    return () => window.removeEventListener("session-expired", expired);
  }, []);
  if (name === null) return <main>Loading…</main>;
  if (name)
    return (
      <Dashboard
        name={name}
        exit={() => {
          user("");
          toggle(false);
          reveal(false);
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
        {demoNotice}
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
        <div className="password">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            autoComplete={signup ? "new-password" : "current-password"}
            type={visible ? "text" : "password"}
            name="password"
            required
            minLength={signup ? 8 : 1}
            placeholder={signup ? "At least 8 characters" : ""}
          />
          <button
            type="button"
            className="plain"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => reveal(!visible)}
          >
            {visible ? "Hide" : "Show"}
          </button>
        </div>
        <div role="alert">{error}</div>
        <button disabled={busy}>
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </button>
        <button
          disabled={busy}
          className="plain"
          type="button"
          onClick={() => {
            toggle(!signup);
            reveal(false);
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
  const [history, browse] = useState(false);
  const [day, date] = useState(today);
  const [type, tab] = useState("daily");
  const [report, show] = useState<Report>();
  const [revision, reload] = useState(0);
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [remove, ask] = useState<Entry>();
  const [notice, notify] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => notify(""), 3500);
    return () => clearTimeout(timeout);
  }, [notice]);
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
    notify("");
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
        <div role="status" className="notice">
          {notice}
        </div>
        {demoNotice}
        <section className="intro">
          <div>
            <p>Hello, {name}</p>
            <h1>Glucose journal</h1>
          </div>
          {!history && (
            <input
              aria-label="Selected date"
              type="date"
              value={day}
              max={today()}
              onChange={(e) => date(e.target.value)}
            />
          )}
        </section>
        <nav>
          {["Daily", "Month to date", "Previous month"].map((title, n) => {
            const key = ["daily", "mtd", "monthly"][n];
            return (
              <button
                key={key}
                aria-pressed={!history && type === key}
                onClick={() => {
                  browse(false);
                  tab(key);
                }}
              >
                {title}
              </button>
            );
          })}
          <button aria-pressed={history} onClick={() => browse(true)}>
            History
          </button>
        </nav>
        {history ? (
          <History
            select={(d) => {
              date(d);
              tab("daily");
              browse(false);
            }}
          />
        ) : (
          <>
            {!draft && !remove && error && (
              <div role="alert">
                {error} <button onClick={refresh}>Retry</button>
              </div>
            )}
            {!day ? (
              <p>Choose a date.</p>
            ) : !report ? (
              !error && (
                <p className="loading" role="status">
                  Loading readings…
                </p>
              )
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
                                warn("");
                                ask(r);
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
          </>
        )}{" "}
      </main>
      {remove && (
        <DeleteDialog
          item={remove}
          busy={busy}
          error={error}
          onClose={() => {
            ask(undefined);
            warn("");
          }}
          onConfirm={() =>
            perform(async () => {
              await api("readings/" + remove.id, "DELETE");
              ask(undefined);
              notify("Reading deleted.");
              refresh();
            })
          }
        />
      )}
      {draft && (
        <dialog
          aria-labelledby="reading-title"
          ref={dialog}
          onCancel={(e) => {
            if (busy) e.preventDefault();
            else {
              edit(undefined);
              warn("");
            }
          }}
        >
          <ReadingForm
            draft={draft}
            error={error}
            busy={busy}
            close={() => {
              edit(undefined);
              warn("");
            }}
            save={(data) => {
              perform(async () => {
                await api(
                  "readings" + (draft.id ? "/" + draft.id : ""),
                  draft.id ? "PATCH" : "POST",
                  data,
                );
                edit(undefined);
                notify(draft.id ? "Reading updated." : "Reading saved.");
                tab("daily");
                date(data.date);
                refresh();
              });
            }}
          />
        </dialog>
      )}
    </>
  );
}
createRoot(document.querySelector("#root")!).render(<App />);
