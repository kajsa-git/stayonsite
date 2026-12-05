// Vilka CRM-anrop Kajsa ska trycka Godkänn på innan de körs. Allt som når kunder,
// uthyrare eller hemsidan, eller ändrar affärens läge. Verktygsnamnen kan ha
// anslutningens prefix (crm__crm_send_email), därför endsWith.
const ALLTID = ["crm_send_email", "crm_update_request_status"];

const satt = (input: unknown, falt: string) =>
  !!input && typeof input === "object" && (input as Record<string, unknown>)[falt] !== undefined;

export function kraverGodkannande(toolName: string, toolInput: unknown): boolean {
  if (ALLTID.some((n) => toolName.endsWith(n))) return true;
  // Publicering på hemsidan, prospektlänken och statusbyte (ledig/uthyrd styr vad som syns).
  if (toolName.endsWith("crm_update_property")) {
    return ["published", "prospektPublished", "status"].some((f) => satt(toolInput, f));
  }
  // Statusbyte skickar eller drar tillbaka erbjudandet på kundens länk.
  if (toolName.endsWith("crm_update_match")) return satt(toolInput, "status");
  return false;
}
