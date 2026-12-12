import config from "../../vercel.json" with { type: "json" };

// Use weekday names. Cloudflare numbers days from Sunday = 1, GitHub and
// Vercel from Sunday = 0. Keep credentials and UTC hours for each endpoint.
export const jobs = [
  ...config.crons.map(job => ({
    ...job,
    schedule: job.schedule.replace(/ 1$/, " MON"),
  })),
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
