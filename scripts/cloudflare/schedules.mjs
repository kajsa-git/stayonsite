// All times UTC. Use named weekdays to avoid the different numeric conventions.
export const jobs = [
  { path: "/api/cron/property-intake-notifications", schedule: "*/5 * * * *" },
  { path: "/api/cron/email-sync", schedule: "*/15 5-20 * * *" },
  { path: "/api/cron/landlord-dialog-replies", schedule: "*/5 * * * *" },
  { path: "/api/cron/landlord-dialog-replies-full", schedule: "17 * * * *" },
  { path: "/api/cron/landlord-sms-replies", schedule: "*/5 * * * *" },
  { path: "/api/cron/landlord-images", schedule: "*/5 * * * *" },
  { path: "/api/cron/agreement-reminders", schedule: "0 7 * * *" },
  { path: "/api/cron/contract-reminders", schedule: "0 7 * * *" },
  { path: "/api/cron/fortnox-keepalive", schedule: "0 8 * * MON" },
  { path: "/api/cron/property-review", schedule: "0 6 * * *" },
  { path: "/api/cron/owner-dedupe", schedule: "30 5 * * *" },
  { path: "/api/cron/reply-engine", schedule: "*/5 5-20 * * *", qualification: true },
  { path: "/api/cron/qualification-replies", schedule: "*/15 6-16 * * MON-FRI", qualification: true },
];

export async function executeSchedule(cron, env, target) {
  const due = jobs.filter(job => job.schedule === cron);
  if (!due.length) throw Error("Unknown schedule");
  const results = await Promise.allSettled(due.map(async job => {
    const key = job.qualification ? env.QUALIFICATION_SYNC_SECRET : env.CRON_SECRET;
    if (!key) throw Error("Missing scheduler credentials");
    const res = await target.fetch("https://www.stayonsite.se" + job.path, {
      headers: { authorization: "Bearer " + key }
    });
    await res.arrayBuffer();
    if (!res.ok) throw Error("Request failed");
  }));
  const failed = due.filter((_, i) => results[i].status === "rejected");
  if (failed.length) throw Error("Failed jobs " + failed.map(job => job.path).join(", "));
}
