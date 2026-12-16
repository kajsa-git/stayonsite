import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildInvoicePeriods, createFortnoxInvoiceDraftPatch, normalizeOrgNr, refreshFortnoxKeepAlive, verifyFortnoxAccess } from "./fortnox";
import { companies, integrations, matches, properties, requests } from "./schema";
import { createTestDb, type TestDB } from "./test-db";

describe("Fortnox invoice helpers", () => {
  it("delar en tidsbestämd period per kalendermånad", () => {
    expect(buildInvoicePeriods("2026-07-15", "2026-09-03")).toEqual([
      { start: "2026-07-15", end: "2026-07-31" },
      { start: "2026-08-01", end: "2026-08-31" },
      { start: "2026-09-01", end: "2026-09-03" },
    ]);
  });

  it("skapar första månadsperioden för löpande uppdrag", () => {
    expect(buildInvoicePeriods("2026-02-10", null, true)).toEqual([
      { start: "2026-02-10", end: "2026-02-28", ongoing: true },
    ]);
  });

  it("normaliserar organisationsnummer för matchning", () => {
    expect(normalizeOrgNr("559213-7102")).toBe("5592137102");
  });
});

describe("refreshFortnoxKeepAlive", () => {
  let db: TestDB;
  let cleanup: () => void;

  beforeEach(async () => {
    ({ db, cleanup } = await createTestDb("crm-fortnox-keepalive"));
    vi.stubEnv("FORTNOX_CLIENT_ID", "test");
    vi.stubEnv("FORTNOX_CLIENT_SECRET", "test");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    cleanup();
  });

  it("kontrollerar båda läsbehörigheterna utan att returnera kunduppgifter eller feltexter", async () => {
    await db.insert(integrations).values({
      provider: "fortnox", accessToken: "test", refreshToken: "test-refresh", expiresAt: new Date(Date.now() + 3600000),
    });
    vi.mocked(fetch)
      .mockResolvedValueOnce(Response.json({ Customers: [{ Name: "Testbolag" }] }))
      .mockResolvedValueOnce(Response.json({ ErrorInformation: { Message: "Nekad" } }, { status: 403 }));
    expect(await verifyFortnoxAccess(db)).toEqual({ customers: true, invoices: false });
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const resource of ["customers", "invoices"]) {
      expect(fetch).toHaveBeenCalledWith(`https://api.fortnox.se/3/${resource}?limit=1`, expect.objectContaining({ method: "GET" }));
    }
  });

  it("provar ekonomibehörigheter med enbart GET och visar bara ja eller nej", async () => {
    await db.insert(integrations).values({
      provider: "fortnox", accessToken: "test", refreshToken: "test-refresh", expiresAt: new Date(Date.now() + 3600000),
    });
    const keys = ["Customers", "Invoices", "FinancialYears", "Projects", "CostCenters", "Suppliers",
      "SupplierInvoices", "InvoicePayments", "CompanyInformation", "Currencies"];
    for (const key of keys) {
      vi.mocked(fetch).mockResolvedValueOnce(Response.json({
        [key]: key === "CompanyInformation" ? { Name: "private" } : [],
      }));
    }
    expect(await verifyFortnoxAccess(db, true)).toEqual(Object.fromEntries(keys.map(k => [k.toLowerCase(), true])));
    expect(vi.mocked(fetch).mock.calls.every(([, options]) => options?.method === "GET")).toBe(true);
  });

  it("hoppar över en oanvänd koppling utan att kontakta Fortnox", async () => {
    expect(await refreshFortnoxKeepAlive(db)).toEqual({ skipped: "not_connected" });
    expect(fetch).not.toHaveBeenCalled();
    expect(await db.select().from(integrations)).toHaveLength(0);
  });

  it("rapporterar fortfarande fel när en befintlig anslutning nekas", async () => {
    await db.insert(integrations).values({ provider: "fortnox", refreshToken: "old" });
    vi.mocked(fetch).mockResolvedValueOnce(new Response("denied", { status: 401 }));
    await expect(refreshFortnoxKeepAlive(db)).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("förnyar en befintlig anslutning utan att skapa fakturor", async () => {
    await db.insert(integrations).values({ provider: "fortnox", refreshToken: "old" });
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({
      access_token: "test-access", refresh_token: "new", expires_in: 3600,
    }));
    expect(await refreshFortnoxKeepAlive(db)).toEqual({ skipped: false });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("https://apps.fortnox.se/oauth-v1/token", expect.anything());
    const [saved] = await db.select().from(integrations);
    expect(saved.refreshToken).toBe("new");
  });
});

describe("createFortnoxInvoiceDraftPatch", () => {
  let db: TestDB;
  let cleanup: () => void;
  let invoicePayloads: unknown[];

  beforeEach(async () => {
    ({ db, cleanup } = await createTestDb("crm-fortnox"));
    invoicePayloads = [];
    await db.insert(integrations).values({
      provider: "fortnox",
      accessToken: "access-token",
      refreshToken: "refresh-token",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      refreshTokenExpiresAt: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    });
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input.toString();
      if (url.includes("/invoices?externalinvoicereference1=")) {
        return new Response(JSON.stringify({ Invoices: [] }), { status: 200 });
      }
      if (url.endsWith("/invoices") && init?.method === "POST") {
        invoicePayloads.push(JSON.parse(String(init.body)));
        return new Response(JSON.stringify({ Invoice: { DocumentNumber: "1001" } }), { status: 200 });
      }
      throw new Error(`Unexpected Fortnox call: ${url}`);
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
  });

  it("skapar rader från accepterad matchs stämplade datum och offerRentOut", async () => {
    await db.insert(companies).values({ id: "c1", name: "Acme Bygg", customerNumber: "77" });
    await db.insert(properties).values({ id: "p1", address: "Gatan 1", city: "Boden" });
    await db.insert(requests).values({
      id: "r1",
      companyId: "c1",
      status: "won",
      city: "Boden",
      startDate: "2026-07-01",
      endDate: "2026-09-30",
      monthlyValue: 12000,
      billingProjectId: "PROJ-9",
      wonPropertyId: "p1",
    });
    await db.insert(matches).values({
      id: "m1",
      requestId: "r1",
      propertyId: "p1",
      status: "accepted",
      offerRentOut: 26000,
      offerStartDate: "2026-08-10",
      offerEndDate: "2026-09-05",
      offerOngoing: false,
    });

    const [request] = await db.select().from(requests).where(eq(requests.id, "r1"));
    const patch = await createFortnoxInvoiceDraftPatch("r1", request, { db });

    expect(patch.fortnoxInvoiceNumber).toBe("1001");
    expect(invoicePayloads).toHaveLength(1);
    const invoice = invoicePayloads[0] as {
      Invoice: {
        YourReference: string;
        InvoiceRows: { Description: string; Price: number }[];
      };
    };
    expect(invoice.Invoice.YourReference).toBe("PROJ-9");
    expect(invoice.Invoice.InvoiceRows.map((row) => ({ Description: row.Description, Price: row.Price }))).toEqual([
      { Description: "Projektboende Boden, 2026-08-10 - 2026-08-31", Price: 26000 },
      { Description: "Projektboende Boden, 2026-09-01 - 2026-09-05", Price: 26000 },
    ]);
  });
});
