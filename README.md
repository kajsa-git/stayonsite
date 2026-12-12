# StayOnSite

Quick lodgings finder for construction workers.

## About

StayOnSite helps construction companies find nearby accommodations for their workers. Built with modern web technologies for a fast, responsive experience.

## Development

Use Node.js 24 and pnpm 10.33.0, matching the production workflow.
Next.js App Router serves the site and CRM. Pages use React, TypeScript,
Tailwind CSS and shadcn/ui. Forms use React Hook Form and Zod.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:8080. For local CRM work use an isolated SQLite database
and test credentials. Legacy scripts using a Turso URL cannot update live data.
Keep secrets, exports, OAuth tokens and generated bundles out of Git.

```bash
pnpm test --run
node --test scripts/cloudflare/tests/schedules.test.mjs
pnpm cf:build
```

## Production on Cloudflare

On a push to main, [Cloudflare production](.github/workflows/cloudflare.yml)
tests the code, builds with OpenNext and publishes a tagged version of the
`stayonsite` Worker. The same flow runs after a successful automated article
build. IndexNow waits for a successful publication. The release key is scoped to
this Worker. Manage DNS, Worker routes, migrations and trigger changes separately.
HyrUtSmart has its own Worker and release workflow in its own repository.

- `worker.mjs` routes requests to the EU SQLite-backed Durable Object. Keep
  `CRM_GENERATION` fixed across releases. Changing it selects another database.
- `scripts/cloudflare/schedules.mjs` maps the Cloudflare UTC triggers in
  `wrangler.jsonc` to twelve CRM jobs. Leave the old GitHub schedules off.
- Originals and WebP variants stay in R2. The Images binding processes new
  uploads. Web traffic uses the canonical host `www.stayonsite.se`.
- After a release, check the homepage, a city, listings, an actual image,
  sitemap, CRM sign-in and a scheduled run. Avoid creating customer messages
  or test leads in production.

For an application rollback, select the last working Cloudflare version with the
same verified CRM generation and compatible schema. Confirm scheduled jobs run
once. A code rollback leaves SQLite and R2 data in place. The pre-cutover
snapshot and former Turso database are historical copies. Never deploy the
one-time staging importer over a live Worker or switch production back to a
stale snapshot. Vercel projects are retired and Git deployments are disabled.

## Project Structure

```
src/
├── components/     # Reusable UI components
├── views/          # Page components used by the app/ routes
├── hooks/          # Custom React hooks
├── contexts/       # React contexts
├── lib/            # Utility functions
├── types/          # TypeScript types
└── data/           # Static data
```

## License

Private - All rights reserved

## Contact

For questions or support, contact [kajsa@stayonsite.se](mailto:kajsa@stayonsite.se)
