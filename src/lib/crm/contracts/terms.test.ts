import { describe, expect, it } from "vitest";
import { terms } from "./terms";

describe("Villkor i avtalsutkast", () => {
  it.each(terms)("$title har en egen etikett per fält på båda språken", ({ labels, sv, en }) => {
    for (const text of [sv, en]) {
      const placeholders = text.match(/\[\[[^\[\]]+\]\]/g) ?? [];
      expect(placeholders.length).toBeGreaterThan(0);
      expect(labels).toHaveLength(placeholders.length);
    }
    const normalized = labels.map(label => label.trim().toLocaleLowerCase("sv-SE"));
    expect(normalized).not.toContain("");
    expect(new Set(normalized).size).toBe(labels.length);
  });

  it("behåller ordning, grupp och motpart för varje villkor", () => {
    expect(terms.map(({ title, group, party }) => [title, group, party ?? "both"])).toEqual([
      ["Avtalspart och behörighet", "basics", "landlord"],
      ["Avtalspart och beställare", "basics", "tenant"],
      ["Tillträde och leverans", "basics", "landlord"],
      ["Projektstart och avbokning", "basics", "tenant"],
      ["Hyrestid och uppsägning", "basics", "both"],
      ["Hyra, tillägg och betalning", "basics", "both"],
      ["Antal boende och parkering", "home", "both"],
      ["Rum, sängar och utrustning", "home", "both"],
      ["El och driftskostnader", "home", "both"],
      ["Städning och utflyttning", "home", "both"],
      ["Deposition och avräkning", "extra", "both"],
      ["Skador, inventarier och besiktning", "home", "both"],
      ["Fel, snöröjning och underhåll", "home", "landlord"],
      ["Fel och information till personal", "home", "tenant"],
      ["Förlängning eller ändring", "extra", "both"],
    ]);
  });
});
