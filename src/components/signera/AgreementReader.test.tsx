import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import type { FormatSpan } from "@/lib/crm/contracts/types";
import { ReadingText } from "./AgreementReader";

afterEach(cleanup);

it("emphasizes just the first line of a key section without duplicating text or changing markup", () => {
  const title = "Hyresobjekt";
  const address = "Testgatan 1, Gävle";
  const text = title + "\r\n" + address + "\r\nEgen rad.\n\nHyrestid\nOmfattas inte av en markerad rubrik.";
  const from = text.indexOf(address);
  render(<ReadingText text={text} language="sv" format={[
    { kind: "heading", from: 0, to: title.length }, { kind: "bold", from, to: from + 9 },
  ]} />);
  const paper = screen.getByRole("article");
  expect(paper.textContent).toBe(text);
  expect(paper.querySelectorAll("[data-agreement-key]")).toHaveLength(1);
  expect(paper.querySelector("[data-agreement-key]")?.textContent).toBe(address);
  expect(paper.querySelector("[data-agreement-key] strong")?.textContent).toBe("Testgatan");
});

it("keeps literal text, UTF-16 offsets, list bullets, HTML-like strings and line breaks across overlapping marks", () => {
  const text = "🏠 Ängen\r\n\r\n•  ABCDEF\n• <img src=x>\n\n";
  const from = text.indexOf("ABCDEF");
  render(<ReadingText text={text} language="sv" format={[
    { kind: "italic", from: from + 2, to: from + 6 },
    { kind: "bold", from, to: from + 4 },
    { kind: "bold", from: from + 1, to: from + 3 },
  ]} />);
  const article = screen.getByRole("article");
  expect(article.textContent).toBe(text);
  expect(article.querySelector("img")).toBeNull();
  expect(article.querySelector("strong em")?.textContent).toBe("CD");
  expect(Array.from(article.querySelectorAll("strong"), el => el.textContent).join("")).toBe("ABCD");
  expect(Array.from(article.querySelectorAll("em"), el => el.textContent).join("")).toBe("CDEF");
});

it("keeps one heading per marked line, even with other styles, without a second list of headings", () => {
  const text = "Rent.\n• First\nPeriod!\n• Second\nOther\n• Third";
  const format: FormatSpan[] = ["Rent.", "Period!", "Other"].map(title => ({
    kind: "heading", from: text.indexOf(title), to: text.indexOf(title) + title.length,
  }));
  format.push({ kind: "italic", from: 0, to: 4 });
  const preview = <ReadingText text={text} language="en" format={format} />;
  render(<>{preview}{preview}</>);
  const second = within(screen.getAllByRole("article")[1]);
  const headings = second.getAllByRole("heading", { level: 2 });
  expect(headings.map(h => h.textContent)).toEqual(["Rent.", "Period!", "Other"]);
  expect(headings[0].querySelector("em")?.textContent).toBe("Rent");
  expect(second.queryByRole("button")).toBeNull();
  expect(screen.getAllByRole("article")[1].textContent).toBe(text);
});

it("does not infer headings from bullets or apply invalid or partial styles", () => {
  const text = "• A\n• B\n🏠";
  const { rerender } = render(<ReadingText text={text} language="sv" format={[]} />);
  expect(screen.getByRole("article").textContent).toBe(text);
  expect(screen.queryByRole("heading")).toBeNull();
  rerender(<ReadingText text={text} language="sv" format={[
    { kind: "heading", from: 0, to: 2 },
    { kind: "italic", from: -1, to: 1 },
    { kind: "bold", from: 0, to: text.length - 1 },
  ]} />);
  const article = screen.getByRole("article");
  expect(article.textContent).toBe(text);
  expect(article.querySelector("strong, em, h2, details")).toBeNull();
});
