import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const db = vi.hoisted(() => ({ all: vi.fn(), run: vi.fn() }));
vi.mock("@/lib/crm/db", () => ({ db }));
const endpoint = "https://example.invalid/api/internal/ads";
const auth = { authorization: "Bearer mock-ads-key" };
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
describe("Ads bridge", () => {
  it("denies missing and invalid tokens before querying", async () => {
    vi.stubEnv("ADS_SYNC_TOKEN", "");
    expect((await GET(new Request(endpoint, {headers:auth}))).status).toBe(401);
    vi.stubEnv("ADS_SYNC_TOKEN", "different-token");
    expect((await POST(new Request(endpoint, {method:"POST", headers:auth}))).status).toBe(401);
    expect(db.all).not.toHaveBeenCalled();
    expect(db.run).not.toHaveBeenCalled();
  });
  it("only serves fixed reports and never caches them", async () => {
    vi.stubEnv("ADS_SYNC_TOKEN", "mock-ads-key");
    db.all.mockResolvedValue([]);
    for (const op of ["lead","won","report&start=2026-10-10&end=2026-10-11"]) {
      const result = await GET(new Request(endpoint+"?operation="+op,{headers:auth}));
      expect(result.status).toBe(200);
      expect(result.headers.get("cache-control")).toContain("no-store");
    }
    for (const op of ["report","unknown","report&start=2026-10-10&end=2026-10-10"]) {
      expect((await GET(new Request(endpoint+"?operation="+op,{headers:auth}))).status).toBe(400);
    }
    expect(db.all).toHaveBeenCalledTimes(3);
  });
  it("accepts only typed, bounded receipts", async () => {
    vi.stubEnv("ADS_SYNC_TOKEN", "mock-ads-key");
    db.run.mockResolvedValue({rowsAffected:1});
    const receipt = { ids:["local"], tier:"lead", at:new Date().toISOString() };
    const send = (o:object) => POST(new Request(endpoint, {method:"POST",headers:auth,body:JSON.stringify(o)}));
    for (const change of [{tier:"status"}, {ids:[]}, {at:"never"}, {ids:Array(501).fill("a")}, {sql:"select 1"}]) {
      expect((await send({...receipt,...change})).status).toBe(400);
    }
    expect(await (await send(receipt)).json()).toEqual({marked:1});
    expect(db.run).toHaveBeenCalledTimes(1);
  });
});
