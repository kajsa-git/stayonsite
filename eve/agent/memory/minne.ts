import { defineMemory } from "eve/memory";
import { fileMemory } from "eve/memory/file";
import { kajsasScope } from "../lib/minnes-scope.ts";

// Kajsas preferenser och arbetssätt, sparat i en privat Vercel Blob-butik. Lärdomar om hur
// agenten själv ska arbeta ligger i minnesplatsen lardomar.
export default defineMemory({
  description:
    "Kom ihåg Kajsas preferenser och arbetssätt som gäller framåt: hur uthyrare ska kontakta henne i " +
    "Facebook-inlägg, grupper hon vill hoppa över, orter och kunder hon prioriterar, hur hon vill ha " +
    "sammanfattningar. Spara inte enskilda förfrågningar, priser eller kontaktuppgifter; de finns i CRM:et.",
  provider: fileMemory({ maxCharacters: 8_000 }),
  scope: (ctx) => kajsasScope(ctx.session.auth.current),
});
