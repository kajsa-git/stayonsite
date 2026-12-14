import { ZodError } from "zod";

export class ContractError extends Error {
  constructor(public status: number, message: string, public english = "Please check your details and try again.") {
    super(message);
  }
}

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
};
export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers });
}
export function pdfResponse(bytes: Uint8Array, filename: string) {
  return new Response(new Uint8Array(bytes), { headers: {
    ...headers,
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="StayOnSite.pdf"; filename*=UTF-8''${encodeURIComponent(filename).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16))}`,
  } });
}

export async function handle(request: Request, run: () => Promise<Response>) {
  try {
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      // Next normalizes loopback request URLs to localhost. Browsers send
      // the actual Host header (e.g. 127.0.0.1) in the Origin. The live
      // Worker accepts only the canonical HTTPS origin.
      const url = new URL(request.url);
      const host = request.headers.get("host") || url.host;
      const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
      const expected = local ? url.protocol + "//" + host : "https://www.stayonsite.se";
      if (origin !== expected || ["cross-site", "same-site"].includes(request.headers.get("sec-fetch-site") ?? "")) {
        throw new ContractError(403, "Otillåten förfrågan.", "Request denied.");
      }
    }
    return await run();
  } catch (e) {
    if (e instanceof ContractError) return json({ error: e.message, errorEn: e.english }, e.status);
    if (e instanceof ZodError || e instanceof SyntaxError) {
      return json({ error: "Kontrollera uppgifterna och försök igen.", errorEn: "Please check your details and try again." }, 400);
    }
    // Never log a request body, email, SQL statement or delivery service response.
    console.error("Contract operation failed", request.method, e instanceof Error ? e.name : "unknown");
    return json({ error: "Kunde inte slutföra åtgärden. Ladda om och kontrollera status.", errorEn: "Could not finish. Reopen your link and check the status." }, 500);
  }
}

export async function readJson(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" || Number(request.headers.get("content-length")) > 4096) {
    throw new ContractError(400, "Felaktig förfrågan.");
  }
  const body = await request.text();
  if (body.length > 4096) throw new ContractError(413, "För stor förfrågan.");
  return JSON.parse(body);
}
