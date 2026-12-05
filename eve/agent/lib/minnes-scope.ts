import { kajsasTelegramIds } from "./config.ts";

// Vem som delar Kajsas minnen. Samma minne gäller när hon skriver själv och när CRM:et,
// Facebook-datorn eller ett schema startar en tur. Alla andra får inget minne alls (null).
export function kajsasScope(
  caller: { authenticator?: string; principalId?: string } | null | undefined,
  env: Record<string, string | undefined> = process.env,
): "kajsa" | null {
  if (!caller) return null;
  if (caller.authenticator === "crm" && caller.principalId === "stayonsite-crm") return "kajsa";
  // Facebook-datorn: agenten behöver Kajsas sparade svar och preferenser när den skriver förslag.
  if (caller.authenticator === "mac" && caller.principalId === "kajsas-mac") return "kajsa";
  // Scheman (annonsvakten, veckoreflektionen) kör som appen och behöver också Kajsas minnen.
  if (caller.authenticator === "app" && caller.principalId === "eve:app") return "kajsa";
  const telegramId = caller.principalId?.startsWith("telegram:") ? caller.principalId.slice(9) : null;
  return telegramId && kajsasTelegramIds(env).has(telegramId) ? "kajsa" : null;
}
