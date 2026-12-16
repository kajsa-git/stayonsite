import { test } from "node:test";
import assert from "node:assert/strict";
import { jobs, executeSchedule } from "../schedules.mjs";
import { readFileSync } from "node:fs";

const config = JSON.parse(readFileSync(new URL("../../../wrangler.jsonc", import.meta.url)));
const env = { CRON_SECRET:"cron-test", QUALIFICATION_SYNC_SECRET:"sync-test" };
const triggers = [...new Set(jobs.map(job => job.schedule))];

test("Cloudflare is the only scheduler for CRM jobs", () => {
  const file = path => readFileSync(new URL("../../../" + path, import.meta.url), "utf8");
  const vercel = JSON.parse(file("vercel.json"));
  assert.equal(vercel.git.deploymentEnabled, false);
  assert.equal(vercel.crons?.length ?? 0, 0);
  for (const name of ["email-sync", "qualification-replies", "reply-engine", "eve-update"]) {
    assert.doesNotMatch(file(".github/workflows/" + name + ".yml"), /^\s*schedule:/m);
  }
});

test("the 13 jobs have the right UTC days, triggers and authorization", async () => {
  const seen = new Set();
  for (const cron of triggers) {
    await executeSchedule(cron, env, { fetch: async (url, init) => {
      const {origin, pathname} = new URL(url);
      assert.equal(origin, "https://www.stayonsite.se");
      assert.ok(pathname.startsWith("/api/cron/"));
      assert.ok(!seen.has(pathname));
      seen.add(pathname);
      if (pathname.endsWith("contract-reminders")) assert.equal(cron, "0 7 * * *");
      if (pathname.endsWith("fortnox-keepalive")) assert.equal(cron, "0 8 * * MON");
      if (pathname.endsWith("qualification-replies")) assert.equal(cron, "*/15 6-16 * * MON-FRI");
      const sync = /\/(reply-engine|qualification-replies)$/.test(pathname);
      assert.equal(init.headers.authorization, sync ? "Bearer sync-test" : "Bearer cron-test");
      return Response.json({ok:true});
    }});
  }
  assert.equal(seen.size, 13);
  assert.ok(seen.has("/api/cron/contract-reminders"));
  if (config.vars.JOBS_ENABLED === "true") assert.deepEqual(config.triggers.crons.sort(),triggers.sort());
});

test("parallel jobs complete independently and errors do not leak response data", async () => {
  let completed = 0;
  const call = executeSchedule("*/5 * * * *", env, { fetch: async url => {
    if (url.endsWith("landlord-images")) return new Response("private", {status:500});
    completed++;
    return Response.json({});
  }});
  await assert.rejects(call, {message:"Failed jobs /api/cron/landlord-images"});
  assert.equal(completed, 3);
  await assert.rejects(executeSchedule("0 7 * * *", {}, {fetch:assert.fail}));
});
