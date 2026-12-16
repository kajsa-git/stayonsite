"use client";

import { Badge } from "@/components/ui/badge";
import { t } from "@/data/crm-translations";
import { daysToDeadline } from "@/lib/crm/contracts/reminder-policy";
import type { Contract, ContractState, Signer } from "@/lib/crm/contracts/types";
import { CheckCircle2, CircleDashed, Clock3, CircleX, Ban, Eye, EyeOff, FilePenLine, TriangleAlert } from "lucide-react";

const statuses = {
  draft: { text: "Utkast", icon: FilePenLine },
  pending: { text: "Väntar på signering", icon: Clock3 },
  completed: { text: "Signerat", icon: CheckCircle2 },
  revoked: { text: "Återkallat", icon: Ban },
  expired: { text: "Utgånget", icon: CircleDashed },
  declined: { text: "Avböjt", icon: CircleX },
} as const;

export const endpoint = "/api/crm/contracts";
export const workspace = "/crm/avtal";
export const contractUrl = (id: string) => workspace + "?avtal=" + encodeURIComponent(id);

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString("sv-SE", {
    timeZone: "Europe/Stockholm", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export function signatureCount({ signers }: Contract) {
  return signers.filter(s => s.signedAt).length + " av " + signers.length + " har signerat";
}

export function OpeningStatus({ signers }: { signers: Signer[] }) {
  const count = signers.filter(s => s.firstOpenedAt || s.openedAt || s.signedAt).length;
  const Icon = count ? Eye : EyeOff;
  const at = signers[0]?.firstOpenedAt ?? signers[0]?.openedAt;
  const label = signers.length > 1
    ? t("crm.contract.openCount").replace("{count}", String(count)).replace("{total}", String(signers.length))
    : count ? t("crm.contract.opened") : t("crm.contract.noOpening");
  return (
    <span className={count ? "inline-flex items-center gap-1.5 text-xs font-medium text-primary" : "inline-flex items-center gap-1.5 text-xs text-muted-foreground"}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{label}{signers.length === 1 && at && <> <time dateTime={at}>{dateTime(at)}</time></>}</span>
    </span>
  );
}

export function WaitingFor({ signers }: { signers: Signer[] }) {
  const waiting = signers.filter(s => !s.signedAt);
  if (!waiting.length) return null;
  const names = new Intl.ListFormat("sv").format(waiting.map(s => s.name));
  const latest = waiting.length === 1 && (waiting[0].openedAt ?? waiting[0].firstOpenedAt);
  const ago = latest && daysToDeadline({ expiresAt: latest });
  return (
    <p className="break-words">
      {t("crm.contract.waiting").replace("{names}", () => names)}
      {latest && <time className="text-muted-foreground" dateTime={latest} title={dateTime(latest)}> · {ago === 0
        ? t("crm.contract.today") : ago === -1 ? t("crm.contract.yesterday")
        : t("crm.contract.openedOn").replace("{date}", new Date(latest).toLocaleDateString("sv-SE",
          { timeZone: "Europe/Stockholm", day: "numeric", month: "short" }))}</time>}
    </p>
  );
}

export function Status({ contract }: { contract: Contract }) {
  const state: ContractState = contract.status;
  const failed = state === "pending" && contract.signers.some(s => s.failed && !s.signedAt);
  const { text, icon: Icon } = failed ? { text: "Kontrollera utskick", icon: TriangleAlert } : statuses[state];
  const days = state === "pending" ? daysToDeadline(contract) : null;
  const soon = days !== null && days >= 0 && days <= 3;
  const tone = failed ? "" : state === "completed"
    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : state === "pending" ? "border-amber-200 bg-amber-50 text-amber-900" : "";
  return (
    <Badge variant={failed ? "destructive" : "outline"} className={`w-fit gap-1 ${tone}`}>
      <Icon className="size-3.5" />{text}
      {soon && <span className="font-bold"> · {days === 0 ? t("crm.contract.endsToday") : t("crm.contract.soon")}</span>}
    </Badge>
  );
}
