import { defineMcpClientConnection } from "eve/connections";
import { crmMcpUrl, kravs } from "../lib/config.ts";
import { kraverGodkannande } from "../lib/crm-godkannande.ts";

// Stayonsites CRM via dess MCP-server (/api/mcp). Agenten kan läsa allt och skapa eller
// ändra kunder, kontakter, uthyrare, förfrågningar, bostäder och matchningar, med samma
// regler som CRM:ets gränssnitt. Raderingar finns inte i MCP-servern.
export default defineMcpClientConnection({
  url: crmMcpUrl(),
  description:
    "Stayonsites CRM: förfrågningar, kunder, kontakter, uthyrare, bostäder (objekt), matchningar och erbjudanden, " +
    "inkorg med SMS-svar, dagens att göra, uthyrare med sökorter och Qasa-sökning. Kan skapa och uppdatera kunder, " +
    "kontakter, uthyrare, förfrågningar, bostäder och matchningar, skriva anteckningar, sätta uppföljningar, skapa " +
    "SMS-utkast och skicka mejl från Kajsas Gmail. Kan inte radera.",
  auth: { principalType: "app", getToken: async () => ({ token: kravs("CRM_MCP_WRITE_TOKEN") }) },
  // Det som når kunder, uthyrare eller hemsidan, eller ändrar affärens läge, godkänner
  // Kajsa för varje anrop. Allt annat är interna uppgifter, anteckningar och utkast.
  approval: ({ toolName, toolInput }) => (kraverGodkannande(toolName, toolInput) ? "user-approval" : "not-applicable"),
});
