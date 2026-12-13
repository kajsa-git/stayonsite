import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { TestDB } from "./test-db";
import { createTestDb } from "./test-db";
import { properties } from "./schema";
import { propertyContentHash } from "./property-content-policy";

const state = vi.hoisted(() => ({ db: null as unknown as TestDB }));
vi.mock("./db", () => ({ get db() { return state.db; } }));
vi.mock("./r2", () => ({ R2_BUCKET: "test", r2: {} }));

import { GET } from "../../../app/api/listings/route";
import sitemap from "../../../app/sitemap";
import { loadPublicProperty } from "./public-property";
import { getPublicListingLinks } from "./public-listing-links";
import { HUS_TEST_MARKER, isHusTestProperty } from "./test-property";

let cleanup: () => void;

beforeEach(async () => {
  const created = await createTestDb("website-publication");
  state.db = created.db;
  cleanup = created.cleanup;

  for (const [id, status, published, approved, consent] of [
    ["available", "available", true, true, null],
    ["off-market", "off_market", true, true, null],
    ["rented", "rented", true, true, null],
    ["reserved", "reserved", true, true, null],
    ["reserved-consented", "reserved", true, true, "2026-09-01"],
    ["no-status-consented", null, true, true, "2026-09-01"],
    ["unpublished", "off_market", false, true, "2026-09-01"],
    ["unreviewed", "rented", true, false, "2026-09-01"],
    ["stale", "off_market", true, true, "2026-09-01"],
  ] as const) {
    await state.db.insert(properties).values({
      id, slug: id, status, published, publishConsentAt: consent,
      address: "Privatgatan 9", rentIn: 12345, rentOut: 23456,
      publicName: `Boende ${id}`, publicDescription: "Ett möblerat boende.",
      publicDescriptionEn: "Furnished accommodation.", publicDescriptionPl: "Umeblowane zakwaterowanie.",
      contentReviewStatus: approved ? "approved" : "needs_review",
    });
    const [row] = await state.db.select().from(properties).where(eq(properties.id, id));
    await state.db.update(properties).set({ contentReviewHash: propertyContentHash(row, []) }).where(eq(properties.id, id));
  }
  // A stale approval must not become public just because its status is allowed.
  await state.db.update(properties).set({ publicDescription: "Ändrad text." }).where(eq(properties.id, "stale"));
});

afterEach(() => cleanup());

describe("public website publication", () => {
  it("shows eligible statuses and keeps unconsented reserved, unpublished and unreviewed records private", async () => {
    const response = await GET();
    const rows = await response.json() as Record<string, unknown>[];
    expect(rows.map((row) => row.id).sort()).toEqual(["available", "no-status-consented", "off-market", "rented", "reserved-consented"]);
    for (const row of rows) {
      expect(row).not.toHaveProperty("address");
      expect(row).not.toHaveProperty("rentIn");
      expect(row).not.toHaveProperty("rentOut");
      expect(row).not.toHaveProperty("status");
      expect(row).not.toHaveProperty("publishConsentAt");
    }
    expect((await getPublicListingLinks()).map((row) => row.slug).sort()).toEqual(["available", "no-status-consented", "off-market", "rented", "reserved-consented"]);
  });

  it("reflects publication and removal on the next list, directory, sitemap and detail read", async () => {
    const id = "unpublished";
    const path = "/boenden/" + id;
    for (const published of [true, false]) {
      await state.db.update(properties).set({ published }).where(eq(properties.id, id));
      const response = await GET();
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      const listings = await response.json() as { slug: string }[];
      expect(listings.some(row => row.slug === id)).toBe(published);
      expect((await getPublicListingLinks()).some(row => row.slug === id)).toBe(published);
      expect((await sitemap()).some(row => new URL(row.url).pathname === path)).toBe(published);
      expect(!!(await loadPublicProperty(id, { surface: "web" }))).toBe(published);
    }
    await state.db.update(properties).set({ published: false });
    const empty = await GET();
    expect(empty.headers.get("Cache-Control")).toBe("no-store");
    expect(await empty.json()).toEqual([]);
  });

  it("applies the same gates to direct property links", async () => {
    for (const id of ["available", "no-status-consented", "off-market", "rented", "reserved-consented"]) {
      const result = await loadPublicProperty(id, { surface: "web" });
      expect(result?.row.id).toBe(id);
      expect(result?.row).not.toHaveProperty("address");
      expect(result?.row).not.toHaveProperty("rentIn");
      expect(result?.row).not.toHaveProperty("publishConsentAt");
    }
    for (const id of ["reserved", "unpublished", "unreviewed", "stale"]) {
      expect(await loadPublicProperty(id, { surface: "web" })).toBeNull();
    }
  });

  it("keeps labelled test properties out of public lists but available through their direct link", async () => {
    await state.db.update(properties).set({ notes: `End-to-end test ${HUS_TEST_MARKER}` }).where(eq(properties.id, "available"));
    const rows = await (await GET()).json() as Record<string, unknown>[];
    expect(rows.map((row) => row.id)).not.toContain("available");
    expect((await getPublicListingLinks()).map((row) => row.slug)).not.toContain("available");
    expect((await loadPublicProperty("available", { surface: "web" }))?.row.id).toBe("available");
    expect(isHusTestProperty(`End-to-end test ${HUS_TEST_MARKER}`)).toBe(true);
    expect(isHusTestProperty(null)).toBe(false);
  });
});
