import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LeaseDatePicker } from "./LeaseDatePicker";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Dates({ initial = "", min }: { initial?: string; min?: string }) {
  const [value, setValue] = useState(initial);
  const invalid = !!(min && value && value < min);
  return <Dialog open>
    <DialogContent>
      <DialogTitle>Avtal</DialogTitle>
      <DialogDescription>Hyrestid</DialogDescription>
      <label htmlFor="end">Slutdatum</label>
      <LeaseDatePicker id="end" value={value} min={min} onChange={setValue} invalid={invalid}
        describedBy={invalid ? "error" : undefined} label="Slutdatum" calendarLabel="Välj datum" clearLabel="Rensa datum" />
      {invalid && <span id="error">För tidigt</span>}
    </DialogContent>
  </Dialog>;
}

it("starts on the earliest valid day, selects a local date and clears it inside the draft dialog", async () => {
  render(<Dates min="2030-03-31" />);
  const input = screen.getByLabelText("Slutdatum");
  const trigger = screen.getByRole("button", { name: /Välj datum.*slutdatum/ });
  expect(input).toHaveAttribute("min", "2030-03-31");
  fireEvent.click(trigger);
  const calendar = within(await screen.findByRole("dialog", { name: /Välj datum/ }));
  expect(calendar.getByText("mars 2030")).toBeVisible();
  expect(calendar.getAllByRole("columnheader")[0]).toHaveAccessibleName("måndag");
  expect(calendar.getByRole("gridcell", { name: "30" })).toBeDisabled();
  const first = calendar.getByRole("gridcell", { name: "31" });
  await waitFor(() => expect(first).toHaveFocus());
  fireEvent.click(first);
  expect(input).toHaveValue("2030-03-31");
  await waitFor(() => expect(trigger).toHaveFocus());
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole("button", { name: "Rensa datum" }));
  expect(input).toHaveValue("");
});

it("preserves typed input and validation and closes the calendar alone on Escape", async () => {
  render(<Dates min="2027-01-03" initial="2026-12-30" />);
  const input = screen.getByLabelText("Slutdatum");
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input).toHaveAccessibleDescription("För tidigt");
  fireEvent.change(input, { target: { value: "2027-02-11" } });
  expect(input).toHaveAttribute("aria-invalid", "false");
  fireEvent.keyDown(input, { key: "ArrowDown", altKey: true });
  const calendar = within(await screen.findByRole("dialog", { name: /Välj datum/ }));
  const selected = calendar.getByRole("gridcell", { selected: true });
  expect(selected).toHaveTextContent("11");
  fireEvent.keyDown(selected, { key: "ArrowRight" });
  const next = calendar.getByRole("gridcell", { name: "12" });
  await waitFor(() => expect(next).toHaveFocus());
  fireEvent.keyDown(next, { key: "Escape" });
  expect(input).toHaveValue("2027-02-11");
  expect(await screen.findByRole("dialog", { name: "Avtal" })).toBeVisible();
});
