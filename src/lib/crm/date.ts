// Kalenderdatum i svensk tid (Europe/Stockholm) som "YYYY-MM-DD".
//
// new Date().toISOString() ger UTC-datumet. Sverige är UTC+1/+2, så mellan midnatt
// och 01/02 lokal tid pekar UTC-datumet på *gårdagen* — en återkomst som förfaller
// "idag" flaggades då felaktigt som försenad, och server-filtret lte(followUpDate, today)
// tappade dagens poster. Använd detta överallt en kalenderdag jämförs mot ett datumfält.
const TZ = "Europe/Stockholm";

// SQLite datetime('now') är UTC men saknar tidszon. ISO-tider har redan en.
export function crmTimestamp(value: string): string {
  return value.includes("T") ? value : value.replace(" ", "T") + "Z";
}

export function formatNoteTime(value: string): string {
  return new Date(crmTimestamp(value)).toLocaleString("sv-SE", {
    timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

// en-CA formaterar som YYYY-MM-DD, vilket matchar hur datum lagras i databasen.
export function todayStockholm(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: TZ });
}

// Klockslag i svensk tid som "HH:MM" (samma format som followUpTime).
export function timeStockholm(now = new Date()): string {
  return now.toLocaleTimeString("sv-SE", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
}

// Ett YYYY-MM-DD-datum + n dagar. Räknas på en UTC-midnatt av datumet så att
// själva additionen är DST-/tidszonsoberoende.
export function addDaysYmd(ymd: string, n: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  base.setUTCDate(base.getUTCDate() + n);
  return base.toISOString().slice(0, 10);
}

// Dagens svenska datum + n dagar.
export function plusDaysStockholm(n: number): string {
  return addDaysYmd(todayStockholm(), n);
}
