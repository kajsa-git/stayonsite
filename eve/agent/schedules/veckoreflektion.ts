import { defineSchedule } from "eve/schedules";
import telegram from "../channels/telegram.ts";
import { kajsasChatId } from "../lib/config.ts";
import { vecka } from "../lib/meta-annonser.ts";

// Söndag kväll: agenten går igenom veckans samtal, sparar lärdomar i minnet och skickar Kajsa
// en kort rapport (färdigheten lardomar). Körs i Kajsas chatt, så den ser samma minnen.
export default defineSchedule({
  cron: "0 18 * * 0",
  timezone: "Europe/Stockholm",
  async run({ to, waitUntil, appAuth }) {
    waitUntil(
      to(telegram, { chatId: kajsasChatId() }).send(
        "[Från veckoreflektionen] Dags för veckans genomgång. Följ färdigheten lardomar: läs samtalshistoriken, " +
          "spara det nya i lardomar och minne, och skicka Kajsa en kort rapport.",
        { auth: appAuth, idempotencyKey: `veckoreflektion:${vecka()}` },
      ),
    );
  },
});
