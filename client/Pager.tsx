import { ChevronLeft, ChevronRight } from "lucide-react";

export const pageSize = 8;

type Props = { page: number; total: number; go: (page: number) => void };

export function PageRange({ page, total }: Omit<Props, "go">) {
  return (
    <small>
      {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}{" "}
      readings
    </small>
  );
}

export function Pager({ page, total, go }: Props) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  return (
    <section className="pager" aria-label="Reading pages">
      <button
        className="secondary"
        disabled={page <= 1}
        onClick={() => go(page - 1)}
      >
        <ChevronLeft />
        Previous
      </button>
      <small aria-live="polite">
        Page {page} of {pages}
      </small>
      <button
        className="secondary"
        disabled={page >= pages}
        onClick={() => go(page + 1)}
      >
        Next
        <ChevronRight />
      </button>
    </section>
  );
}
