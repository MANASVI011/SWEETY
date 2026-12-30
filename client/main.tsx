import { Pager, PageRange, pageSize } from "./Pager";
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
  Plus,
  Pencil,
  Trash2,
  LogOut,
  Activity,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  CalendarDays,
  CalendarRange,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  EyeOff,
  Play,
  LockKeyhole,
  UserRound,
  Mail,
  Check,
  ClipboardList,
  CalendarCheck2,
  LoaderCircle,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./style.css";
import { DailyChart } from "./DailyChart";

import { icons, display } from "./journal";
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
    <img src="/mark.svg" alt="" width="34" height="38" />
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
  async function authenticate(fields: Record<string, FormDataEntryValue>) {
    wait(true);
    warn("");
    try {
      const account = await api(
        "auth/" + (signup ? "register" : "login"),
        "POST",
        fields,
      );
      user(account.name);
    } catch (e: any) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  if (name === null)
    return (
      <main className="loading">
        <LoaderCircle className="spin" /> Opening Sweety…
      </main>
    );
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
      <aside className="vista">
        {brand}
        <div className="cover">
          <h2>
            Your glucose,
            <br />
            <em>at a glance.</em>
          </h2>
          <p>Log your readings, spot patterns and see how your days compare.</p>
        </div>
      </aside>
      <div className="signin">
        <form
          key={String(signup)}
          onSubmit={(e) => {
            e.preventDefault();
            authenticate(Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          <h1>{signup ? "Create account" : "Welcome back"}</h1>
          <p>
            {signup
              ? "Start your personal glucose journal."
              : "Sign in to your glucose journal."}
          </p>
          {signup && (
            <label>
              Name
              <div className="field">
                <UserRound />
                <input
                  name="name"
                  autoComplete="name"
                  placeholder="Your name"
                  required
                  maxLength={80}
                />
              </div>
            </label>
          )}
          <label>
            Email
            <div className="field">
              <Mail />
              <input
                name="email"
                autoComplete="email"
                type="email"
                placeholder="you@example.com"
                required
              />
            </div>
          </label>
          <label htmlFor="password">Password</label>
          <div className="field">
            <LockKeyhole />
            <input
              id="password"
              autoComplete={signup ? "new-password" : "current-password"}
              type={visible ? "text" : "password"}
              name="password"
              required
              minLength={signup ? 8 : 1}
              placeholder={
                signup ? "At least 8 characters" : "Enter your password"
              }
            />
            <button
              type="button"
              className="plain"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => reveal(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          <div role="alert">{error}</div>
          <button disabled={busy} className="submit">
            {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
            <ArrowRight />
          </button>
          {!signup && (
            <button
              type="button"
              disabled={busy}
              className="secondary demo"
              onClick={() =>
                authenticate({
                  email: "user@example.test",
                  password: "12345678",
                })
              }
            >
              <Play />
              Try the demo
            </button>
          )}
          <div className="toggle">
            {signup ? "Already registered?" : "New to Sweety?"}{" "}
            <button
              disabled={busy}
              className="link"
              type="button"
              onClick={() => {
                toggle(!signup);
                reveal(false);
                warn("");
              }}
            >
              {signup ? "Sign in" : "Create an account"}
            </button>
          </div>
          {demoNotice}
        </form>
      </div>
    </main>
  );
}

function DateControl({
  day,
  change,
}: {
  day: string;
  change: (value: string) => void;
}) {
  const shift = (step: number) => {
    const next = new Date((day || today()) + "T00:00:00Z");
    next.setUTCDate(next.getUTCDate() + step);
    change(next.toISOString().slice(0, 10));
  };
  return (
    <div className="date-bar">
      <button
        className="plain"
        aria-label="Previous day"
        disabled={day === "0001-02-01"}
        onClick={() => shift(-1)}
      >
        <ChevronLeft />
      </button>
      <label>
        <CalendarDays />
        {day ? display(day) : "Choose date"}
        <input
          aria-label="Selected date"
          type="date"
          value={day}
          max={today()}
          min="0001-02-01"
          onChange={(e) => change(e.target.value)}
          onClick={(e) => e.currentTarget.showPicker?.()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.currentTarget.showPicker?.();
            }
          }}
        />
      </label>
      <button
        className="plain"
        aria-label="Next day"
        disabled={!day || day >= today()}
        onClick={() => shift(1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}

function Dashboard({ name, exit }: { name: string; exit: () => void }) {
  const [history, browse] = useState(false);
  const [day, date] = useState(() =>
    name === "Sweety Demo" && today() >= "2026-12-30" ? "2026-12-30" : today(),
  );
  const [type, tab] = useState("daily");
  const [reportPage, setReportPage] = useState(1);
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
  useEffect(() => setReportPage(1), [type, day, history]);
  const page = Math.min(
    reportPage,
    Math.max(1, Math.ceil((report?.count ?? 0) / pageSize)),
  );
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
    : report?.items.slice((page - 1) * pageSize, page * pageSize) || [];
  const refresh = () => reload((n) => n + 1);
  return (
    <>
      <header>
        <section>
          {brand}
          <div className="profile">
            <span className="avatar">
              {name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0])
                .join("")
                .toUpperCase()}
            </span>
            <span className="greeting">Hello, {name}</span>
            <button
              className="plain signout"
              aria-label="Sign out"
              disabled={busy}
              onClick={() =>
                perform(async () => {
                  await api("auth/logout", "POST");
                  exit();
                })
              }
            >
              <LogOut />
              <span>Sign out</span>
            </button>
          </div>
        </section>
      </header>
      <main className="journal">
        <div role="status" className="notice">
          {notice && <Check />}
          {notice}
        </div>
        <section className={history ? "intro browsing" : "intro"}>
          <h1>Glucose journal</h1>
          {!history && <DateControl day={day} change={date} />}
          <button
            className="add"
            disabled={busy || !day}
            onClick={() => {
              warn("");
              edit({
                slot:
                  daily && !history ? (rows.find((r) => !r.id)?.slot ?? 0) : 0,
                value: "",
                date: day || today(),
              });
            }}
          >
            <Plus />
            Add reading
          </button>
        </section>
        <nav aria-label="Reports">
          {["Daily", "Month to date", "Previous month", "History"].map(
            (title, n) => {
              const key = ["daily", "mtd", "monthly", "history"][n];
              const Icon = [
                CalendarCheck2,
                CalendarRange,
                CalendarClock,
                Clock3,
              ][n];
              return (
                <button
                  key={key}
                  aria-pressed={n === 3 ? history : !history && type === key}
                  onClick={() => {
                    browse(n === 3);
                    if (n !== 3) tab(key);
                  }}
                >
                  <Icon />
                  {title}
                </button>
              );
            },
          )}
        </nav>
        {history && error && <div role="alert">{error}</div>}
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
                <article className="summary">
                  <b>
                    <CalendarDays />
                    {display(report.start)}
                    {!daily && " – " + display(report.end)}
                  </b>
                  {report.count ? (
                    <div className="stats">
                      {["Average", "Lowest", "Highest", "Readings"].map(
                        (label, i) => {
                          const Icon = [
                            Activity,
                            ArrowDownRight,
                            ArrowUpRight,
                            ClipboardList,
                          ][i];
                          return (
                            <div key={label}>
                              <span>
                                <Icon />
                                {label}
                              </span>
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
                              {i < 3 ? (
                                <small>mg/dl</small>
                              ) : daily ? (
                                <small>of 4</small>
                              ) : null}
                            </div>
                          );
                        },
                      )}
                    </div>
                  ) : (
                    <div className="empty">
                      <h2>
                        No readings for this {daily ? "day" : "period"} yet.
                      </h2>
                      <p>
                        {daily
                          ? "Choose a time slot below to start your log."
                          : "Select a different date to see more readings."}
                      </p>
                    </div>
                  )}
                </article>
                {!daily && report.count > 0 && (
                  <Trend items={report.items} end={report.end} />
                )}
                <div className={daily ? "columns" : "monthly"}>
                  {(daily || report.count > 0) && (
                    <div className="panel entries">
                      <section className="panel-head">
                        <h2>
                          <Droplet />
                          {daily ? "Daily readings" : "Reading history"}
                        </h2>
                        {!daily && (
                          <PageRange page={page} total={report.count} />
                        )}
                        {daily && (
                          <div
                            className="progress"
                            aria-label={report.count + " of 4 readings"}
                          >
                            {slots.map((s, i) => (
                              <i
                                key={s}
                                className={i < report.count ? "filled" : ""}
                              />
                            ))}
                          </div>
                        )}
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
                      {!daily && (
                        <Pager
                          page={page}
                          total={report.count}
                          go={setReportPage}
                        />
                      )}
                    </div>
                  )}
                  {daily && <DailyChart items={report.items} />}
                </div>
              </>
            )}
          </>
        )}
        {demoNotice}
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
                browse(false);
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
