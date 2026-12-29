import "./dom";
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { cleanup, render, fireEvent, screen } from "@testing-library/react";
import { ReadingForm, type Entry } from "../client/ReadingForm";

afterEach(cleanup);
const draft = { date: "2026-10-15", slot: 0, value: "" };
function open(initial: Entry = draft) {
  const saved: Entry[] = [];
  const props = {
    draft: initial,
    busy: false,
    close: () => {},
    error: "",
    save: (data: Entry) => saved.push(data),
  };
  const { rerender } = render(<ReadingForm {...props} />);
  return {
    saved,
    input: screen.getByLabelText(/Glucose/) as HTMLInputElement,
    submit: () => fireEvent.click(screen.getByText("Save reading")),
    serverError: (error: string) =>
      rerender(<ReadingForm {...props} error={error} />),
  };
}
for (const value of ["", "39", "601", "100.5"]) {
  test("reject invalid glucose " + (value || "blank"), () => {
    const { input, submit, saved } = open();
    fireEvent.change(input, { target: { value } });
    submit();
    assert.match(
      screen.getByRole("alert").textContent!,
      value ? /whole number/ : /enter a glucose value/,
    );
    assert.equal(document.activeElement, input);
    assert.equal(saved.length, 0);
  });
}
test("reject future dates", () => {
  const form = open({ ...draft, value: 90 });
  fireEvent.change(screen.getByLabelText("Date"), {
    target: { value: "2999-10-01" },
  });
  form.submit();
  assert.match(screen.getByRole("alert").textContent!, /future/);
  assert.deepEqual(form.saved, []);
});
for (const value of [40, 600]) {
  test("save boundary " + value, () => {
    const form = open();
    fireEvent.change(form.input, { target: { value: String(value) } });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });
    form.submit();
    assert.deepEqual(form.saved, [{ date: draft.date, value, slot: 2 }]);
  });
}
test("edit a reading without losing changes on conflict or network failure", () => {
  const form = open({ ...draft, id: 2, value: 92 });
  assert.equal(form.input.value, "92");
  fireEvent.change(form.input, { target: { value: "103" } });
  form.submit();
  for (const error of [
    "Duplicate slot",
    "Connection failed. Please try again.",
  ]) {
    form.serverError(error);
    assert.equal(screen.getByRole("alert").textContent, error);
    assert.equal(form.input.value, "103");
  }
  assert.deepEqual(form.saved, [{ ...draft, value: 103 }]);
});
