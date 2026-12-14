import { cpSync, existsSync, mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";

// Only retain public files, never the OpenNext server, data cache or environment.
const assets = ".open-next/assets/_next/static";
const cache = ".open-next/previous-static";
const current = join(cache, "current");
const older = join(cache, "older");
if (!readdirSync(join(assets, "chunks")).some(name => /^webpack-.*\.js$/.test(name))) {
  throw new Error("Missing Next runtime in build");
}
mkdirSync(cache, { recursive: true });
// Snapshot the unmodified build first. Otherwise retained assets accumulate.
cpSync(assets, ".open-next/new-static", { recursive: true });
for (const release of [current, older]) {
  if (!existsSync(release)) continue;
  cpSync(release, assets, {
    recursive: true,
    force: false,
    filter: path => !path.endsWith(".map"),
  });
}
if (existsSync(older)) renameSync(older, ".open-next/expired-static");
if (existsSync(current)) renameSync(current, older);
renameSync(".open-next/new-static", current);
