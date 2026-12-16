import { requireApprovedSession } from "@/lib/crm/auth";
import { fortnoxRequest, FortnoxApiError } from "@/lib/crm/fortnox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Year = { Id: number; FromDate: string; ToDate: string };
type Voucher = {
  VoucherSeries: string; VoucherNumber: number; TransactionDate: string;
  VoucherRows: Array<{
    Account: number; CostCenter?: string; Project?: string;
    Debit: number; Credit: number; Removed?: boolean;
  }>;
};

const reply = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
});

function read<T>(path: string) {
  return fortnoxRequest<T>(path, { method: "GET", cache: "no-store", signal: AbortSignal.timeout(10000) });
}

// Only the account owner can reconcile individual vouchers. Never forward
// arbitrary paths, customer details, free text or raw provider errors.
export async function GET(req: Request) {
  const session = await requireApprovedSession();
  if (!session) return reply({ error: "Unauthorized" }, 401);
  if (session.user?.email?.toLowerCase() !== "kajsa@stayonsite.se") return reply({ error: "Forbidden" }, 403);

  const params = new URL(req.url).searchParams;
  const date = params.get("date") ?? "";
  const ids = [...new Set((params.get("ids") ?? "").split(","))];
  if (!/^20\d\d-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date || ids.length > 10 ||
      ids.some(id => !/^[A-Z]{1,3}[1-9]\d{0,7}$/.test(id))) {
    return reply({ error: "Invalid fiscal date or voucher list" }, 400);
  }
  try {
    // Fortnox uses a company-specific numeric ID for the financial year.
    const { FinancialYears } = await read<{ FinancialYears: Year[] }>("/financialyears");
    const year = FinancialYears.find(y => y.FromDate <= date && date <= y.ToDate);
    if (!year || !Number.isInteger(year.Id)) return reply({ error: "Unknown financial year" }, 404);

    const vouchers = [];
    for (const id of ids) {
      const [, series, number] = /^([A-Z]+)(\d+)$/.exec(id)!;
      const { Voucher: v } = await read<{ Voucher: Voucher }>(
        `/vouchers/${series}/${number}?financialyear=${year.Id}`,
      );
      if (v.VoucherSeries !== series || String(v.VoucherNumber) !== number ||
          !v.TransactionDate || v.TransactionDate < year.FromDate || v.TransactionDate > year.ToDate) {
        return reply({ error: "Voucher mismatch" }, 502);
      }
      vouchers.push({
        id, date: v.TransactionDate,
        rows: v.VoucherRows.filter(row => !row.Removed).map(row => ({
          account: row.Account, project: row.Project || null, costCenter: row.CostCenter || null,
          debit: row.Debit, credit: row.Credit,
        })),
      });
    }
    return reply({ vouchers });
  } catch (e) {
    return reply({ error: "Voucher lookup failed", upstreamStatus: e instanceof FortnoxApiError ? e.status : undefined }, 502);
  }
}
