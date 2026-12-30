import { display } from "./journal";
import { Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { slots } from "../shared/readings";
import type { Entry } from "./ReadingForm";

type Props = {
  item: Entry;
  busy: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
};
export function DeleteDialog({ item, busy, error, onClose, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="delete-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="confirm">
        <h2 id="delete-title">
          <Trash2 />
          Delete this reading?
        </h2>
        <p>
          {slots[item.slot]} · {display(item.date)}
        </p>
        <strong>{item.value} mg/dl</strong>
        <p>This will also update your reports. You can’t undo this action.</p>
        <div role="alert">{error}</div>
        <section>
          <button className="plain" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button className="danger" disabled={busy} onClick={onConfirm}>
            {busy ? "Deleting…" : "Delete reading"}
          </button>
        </section>
      </div>
    </dialog>
  );
}
