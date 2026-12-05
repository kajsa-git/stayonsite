// MCP-verktygen för CRM:et. Läsverktygen registreras alltid; skrivverktygen bara
// med includeWrites (dvs. när anropet autentiserats med CRM_MCP_WRITE_TOKEN).
// Raderingar exponeras aldrig via MCP — de görs av en människa i CRM-UI:t.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerDashboardTools } from "./tools-dashboards";
import { registerEditTools } from "./tools-edit";
import { registerConversationContextTool, registerEntityTools } from "./tools-entities";
import { registerSearchTools } from "./tools-search";
import { registerEmailReadTools, registerEmailWriteTools } from "./tools-email";
import { registerMessengerWriteTools } from "./tools-messenger";
import { registerOwnerWriteTools } from "./tools-owner";
import { registerSourcingTools } from "./tools-sourcing";
import { registerWorkTools } from "./tools-work";
import { registerWriteTools } from "./tools-write";
import type { DB } from "./shape";

export interface RegisterCrmToolsOpts {
  includeWrites?: boolean;
  includeConversationContext?: boolean;
  db?: DB; // injicerbar för tester — default är den lata produktions-klienten
}

export function registerCrmTools(server: McpServer, opts?: RegisterCrmToolsOpts) {
  registerSearchTools(server, opts);
  registerEntityTools(server, opts);
  registerDashboardTools(server, opts);
  registerWorkTools(server, opts);
  registerSourcingTools(server, opts);
  registerEmailReadTools(server, opts);
  if (opts?.includeConversationContext) registerConversationContextTool(server, opts);
  if (opts?.includeWrites) {
    registerWriteTools(server, opts);
    registerEmailWriteTools(server, opts);
    registerOwnerWriteTools(server, opts);
    registerMessengerWriteTools(server, opts);
    registerEditTools(server, opts);
  }
}
