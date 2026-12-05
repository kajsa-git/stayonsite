import { defineMemory } from "eve/memory";
import { fileMemory } from "eve/memory/file";
import { kajsasScope } from "../lib/minnes-scope.ts";

// Agentens egna lärdomar om hur den ska arbeta, skilt från Kajsas preferenser (minne) så att
// ingen av dem tränger undan den andra. Fylls på direkt när Kajsa rättar agenten och vid
// veckoreflektionen (färdigheten lardomar).
export default defineMemory({
  description:
    "Lärdomar om hur du själv ska arbeta, som en regel per post: när Kajsa rättat dig (vad som var fel och " +
    "hur hon vill ha det), frågor som återkommer och snabbaste vägen till svaret, verktyg eller CRM-anrop " +
    "som brukar gå fel och vad som fungerar i stället. Skriv kort som en instruktion till dig själv, med " +
    "datum i slutet, t.ex. '(lärt 5 dec)'. Inga enskilda förfrågningar, priser eller kontaktuppgifter.",
  provider: fileMemory({ maxCharacters: 8_000 }),
  scope: (ctx) => kajsasScope(ctx.session.auth.current),
});
