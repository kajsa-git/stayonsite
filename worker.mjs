import { DurableObject } from "cloudflare:workers";
import next from "./.open-next/worker.js";
import config from "./vercel.json" with { type: "json" };
import { executeSchedule } from "./scripts/cloudflare/schedules.mjs";

function crm(env) {
  const namespace = env.LOCAL_SIM === "1" ? env.CRM : env.CRM.jurisdiction("eu");
  return namespace.get(namespace.idFromName(env.CRM_GENERATION));
}
export class StayOnSiteCRM extends DurableObject {
  async fetch(request) {
    if (!this.ctx.storage.kv.get("verified")) return new Response("Not ready", { status: 503 });
    return next.fetch(request, { ...this.env, CRM_STORAGE: this.ctx.storage }, this.ctx);
  }
}
const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const live = env.LIVE === "true" && ["stayonsite.se", "www.stayonsite.se"].includes(url.hostname);
    if (!live) {
      if (!env.PREVIEW_KEY || request.headers.get("x-migration-check") !== env.PREVIEW_KEY)
        return new Response("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
      if (!["GET", "HEAD"].includes(request.method) || /^\/api\/(cron|auth\/callback)/i.test(url.pathname))
        return new Response(null, { status: 405 });
    }
    if (live && (url.hostname !== "www.stayonsite.se" || url.protocol !== "https:")) {
      url.host = "www.stayonsite.se";
      url.protocol = "https:";
      return Response.redirect(url, 308);
    }
    const clean = new Request(request);
    clean.headers.delete("x-migration-check");
    clean.headers.delete("x-forwarded-host");
    clean.headers.set("x-forwarded-proto", "https");
    const result = await crm(env).fetch(clean);
    const response = new Response(result.body, result);
    for (const {key, value} of config.headers.find(rule => rule.source === "/(.*)").headers)
      response.headers.set(key, value);
    if (!live) response.headers.set("X-Robots-Tag", "noindex");
    return response;
  },
  async scheduled(event, env) {
    if (env.LIVE !== "true" || env.JOBS_ENABLED !== "true") return;
    await executeSchedule(event.cron, env, crm(env));
  },
};
export default worker;
