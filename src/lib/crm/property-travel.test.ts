import { describe, expect, it } from "vitest";
import computed from "@/data/property-travel.json";
import { publicTravel, roundApproxMinutes, travelText } from "./property-travel";

describe("roundApproxMinutes", () => {
  it("avrundar till femminuterssteg och aldrig under fem", () => {
    expect(roundApproxMinutes(3)).toBe(5);
    expect(roundApproxMinutes(12)).toBe(10);
    expect(roundApproxMinutes(13)).toBe(15);
    expect(roundApproxMinutes(29)).toBe(30);
  });
});

describe("publicTravel", () => {
  const [slug, auto] = Object.entries((computed as { travel: Record<string, { label: string; minutes: number }> }).travel)[0];

  it("handinmatade avstånd går före och visas exakt", () => {
    const travel = publicTravel(slug, [{ label: "Grindvakten", km: 1, minutes: 3 }]);
    expect(travel).toEqual({ minutes: 3, label: "Grindvakten", approximate: false });
    expect(travelText(travel!)).toBe("3 min till Grindvakten");
  });

  it("annars används den förberäknade tiden som ungefärlig", () => {
    const travel = publicTravel(slug, []);
    expect(travel).toEqual({ minutes: roundApproxMinutes(auto.minutes), label: auto.label, approximate: true });
    expect(travelText(travel!, "sv")).toMatch(/^ca \d+ min till /);
    expect(travelText(travel!, "en")).toMatch(/^approx\. \d+ min to /);
  });

  it("okända boenden får ingen restid", () => {
    expect(publicTravel("finns-inte", null)).toBeNull();
  });
});
