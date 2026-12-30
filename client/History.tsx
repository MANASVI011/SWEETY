import { Pager, PageRange, pageSize } from "./Pager";
import { icons, display } from "./journal";
import { useEffect, useState } from "react";
import { History as Clock, ArrowUpRight } from "lucide-react";
import { api } from "./api";
import { slots } from "../shared/readings";
import type { Entry } from "./ReadingForm";

type Result = { items: Entry[]; total: number; page: number };
export function History({ select }: { select: (day: string) => void }) {
  const [page, go] = useState(1);
  const [result, setResult] = useState<Result>();
  const [error, warn] = useState("");
  const [retry, refresh] = useState(0);

  useEffect(() => {
    let current = true;
    warn("");
    setResult(undefined);
    api("readings?page=" + page + "&limit=" + pageSize)
      .then((data) => {
        if (!current) return;
        const last = Math.max(1, Math.ceil(data.total / pageSize));
        if (page > last) go(last);
        else setResult(data);
      })
      .catch((e) => {
        if (current) warn(e.message);
      });
    return () => {
      current = false;
    };
  }, [page, retry]);
  if (error)
    return (
      <div role="alert">
        {error}
        <button onClick={() => refresh((n) => n + 1)}>Retry</button>
      </div>
    );
  if (!result)
    return (
      <p className="loading" role="status">
        Loading history…
      </p>
    );
  if (!result.total)
    return <p className="loading">No readings yet. Choose Daily to add one.</p>;

  return (
    <div className="history panel">
      <section className="panel-head">
        <h2>
          <Clock />
          All readings
        </h2>
        <PageRange page={result.page} total={result.total} />
      </section>
      <div className="list">
        {result.items.map((item) => {
          const Icon = icons[item.slot];
          return (
            <section key={item.id}>
              <span className={"icon i" + item.slot}>
                <Icon />
              </span>
              <div className="title">
                {slots[item.slot]}
                <small>{display(item.date)}</small>
              </div>
              <b>
                {item.value} <small>mg/dl</small>
              </b>
              <button className="plain" onClick={() => select(item.date)}>
                View day
                <ArrowUpRight />
              </button>
            </section>
          );
        })}
      </div>
      <Pager page={result.page} total={result.total} go={go} />
    </div>
  );
}
