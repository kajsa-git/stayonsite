import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssets from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default { ...defineCloudflareConfig({ incrementalCache: staticAssets }), buildCommand: "pnpm build" };
