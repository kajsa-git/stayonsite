import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../../../app/api/crm/fortnox/vouchers/route";

const mocks = vi.hoisted(() => ({ session: vi.fn(), request: vi.fn() }));
vi.mock("./auth", () => ({ requireApprovedSession: mocks.session }));
vi.mock("./fortnox", async importOriginal => ({
  ...await importOriginal<typeof import("./fortnox")>(), fortnoxRequest: mocks.request,
}));

const query = (ids = "A12", date = "2026-11-30") => GET(new Request(
  "https://example.test/api/crm/fortnox/vouchers?date=" + date + "&ids=" + encodeURIComponent(ids),
));
const years = { FinancialYears: [{ Id: 4, FromDate: "2026-01-01", ToDate: "2026-12-31" }] };
beforeEach(() => {
  mocks.session.mockReset().mockResolvedValue({ user: { email: "kajsa@stayonsite.se" } });
  mocks.request.mockReset();
});

describe("Fortnox voucher reconciliation", () => {
  it("denies anonymous and other CRM accounts before contacting Fortnox", async () => {
    mocks.session.mockResolvedValueOnce(null).mockResolvedValueOnce({ user: { email: "other@example.test" } });
    expect((await query()).status).toBe(401);
    expect((await query()).status).toBe(403);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("rejects bad dates, paths and oversized requests", async () => {
    for (const id of ["", "A12,../B1", "A12?x=y", "A1,A2,A3,A4,A5,A6,A7,A8,A9,A10,A11"]) {
      expect((await query(id)).status).toBe(400);
    }
    expect((await query("B1", "2026-02-31")).status).toBe(400);
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("uses the correct fiscal ID, deduplicates and omits deleted rows and identifying text", async () => {
    mocks.request.mockResolvedValueOnce(years).mockResolvedValueOnce({ Voucher: {
      VoucherSeries: "A", VoucherNumber: 12, TransactionDate: "2026-11-01", Description: "private",
      VoucherRows: [{ Account: 3004, Project: "9", Removed: true },
        { Account: 3004, Project: "11", Credit: 10.5, Debit: 0, Description: "private" }],
    } });
    const res = await query("A12,A12");
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(await res.json()).toEqual({ vouchers: [{ id: "A12", date: "2026-11-01",
      rows: [{ account: 3004, project: "11", costCenter: null, credit: 10.5, debit: 0 }] }] });
    expect(mocks.request.mock.calls.map(([url, opts]) => [url, opts.method])).toEqual([
      ["/financialyears", "GET"], ["/vouchers/A/12?financialyear=4", "GET"],
    ]);
  });
  it("does not leak provider errors or silently substitute another year", async () => {
    mocks.request.mockResolvedValueOnce(years).mockRejectedValueOnce(new Error("private")).mockResolvedValueOnce(years);
    const res = await query();
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain("private");
    expect((await query("A12", "2025-11-01")).status).toBe(404);
  });
});
