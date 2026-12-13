import { expect, it } from "vitest";
import { matchReadiness } from "./match-readiness";

const project = { status: "matching", startDate: "2027-01-01", endDate: "2027-04-30", endDateOngoing: false, persons: 3, bedsFrom: null };
const home = { status: "available", ownerId: "o", moveInFrom: "2026-12-01", availableTo: null, beds: 3 };
const match = { imageCount: 1, propertyRentOut: 20000, offerRentOut: null, status: "suggested", sentAt: null, sentExternally: false, landlordSignedAt: "2026-12-13" };

it("skiljer på komplett, väntande och ofullständigt förslag", () => {
  expect(matchReadiness(project, home, match).kind).toBe("ready");
  expect(matchReadiness(project, home, { ...match, landlordSignedAt: null }).kind).toBe("wait");
  expect(matchReadiness(project, { ...home, moveInFrom: null }, match).kind).toBe("wait");
  expect(matchReadiness(project, { ...home, beds: 2 }, { ...match, propertyRentOut: null, imageCount: 0 })).toMatchObject({
    kind: "missing", reasons: ["Separata bäddar", "Bilder", "Kundpris"],
  });
  expect(matchReadiness(project, { ...home, availableTo: "2027-01-31" }, match).kind).toBe("inactive");
});

it("visar faktiskt skickat och avböjt före rekommendationen", () => {
  expect(matchReadiness(project, home, { ...match, status: "sent", sentExternally: true }).kind).toBe("sent");
  expect(matchReadiness(project, home, { ...match, status: "rejected", sentAt: "2026-10-10" }).kind).toBe("inactive");
  expect(matchReadiness(project, home, { ...match, status: "accepted" }).kind).toBe("accepted");
});
