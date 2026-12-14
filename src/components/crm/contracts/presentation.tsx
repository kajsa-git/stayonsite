"use client";

import { Badge } from "@/components/ui/badge";
import type { Contract, ContractState } from "@/lib/crm/contracts/types";
import { CheckCircle2, CircleDashed, Clock3, CircleX, Ban, FilePenLine, TriangleAlert } from "lucide-react";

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

export function Status({ contract }: { contract: Contract }) {
  const state: ContractState = contract.status;
  const failed = state === "pending" && contract.signers.some(s => s.failed && !s.signedAt);
  const { text, icon: Icon } = failed ? { text: "Kontrollera utskick", icon: TriangleAlert } : statuses[state];
  return (
    <Badge variant={failed ? "destructive" : state === "completed" ? "default" : state === "pending" ? "secondary" : "outline"} className="w-fit gap-1">
      <Icon className="size-3.5" />{text}
    </Badge>
  );
}
