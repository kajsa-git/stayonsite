import { t } from "@/data/crm-translations";
import type { Request, Property } from "./schema";

type Home = Pick<Property, "status" | "moveInFrom" | "availableTo" | "beds" | "ownerId">;
type Project = Pick<Request, "startDate" | "endDate" | "endDateOngoing" | "persons" | "bedsFrom" | "status">;
type Proposal = {
  status: string;
  sentAt: string | null;
  sentExternally: boolean;
  landlordSignedAt: string | null;
  imageCount: number;
  offerRentOut: number | null;
  propertyRentOut: number | null;
  kalkyl?: { rentOut?: number | null }[] | null;
};

// Advisory only. Sending still requires the server's acceptance for this
// request, home and landlord. Publication consent is independent.
export function matchReadiness(project: Project, home: Home | undefined, match: Proposal) {
  function state(kind: "inactive" | "accepted" | "sent" | "wait" | "missing" | "ready", reasons: string[] = []) {
    return { kind, label: t(`crm.day.${kind}`), reasons };
  }
  if (match.status === "rejected") return state("inactive");
  if (match.status === "accepted") return state("accepted");
  if (match.status === "sent" || match.sentAt || match.sentExternally) return state("sent");
  if (["lost", "archived", "won", "invoiced"].includes(project.status)) return state("inactive");
  if (!home) return state("missing", [t("crm.day.unknown")]);
  if (home.status === "off_market" || home.status === "reserved") return state("inactive");
  if ((project.startDate && home.moveInFrom && home.moveInFrom > project.startDate)
    || (home.availableTo && (project.endDateOngoing || (project.endDate && home.availableTo < project.endDate)))) {
    return state("inactive", [t("crm.day.notAvailable")]);
  }
  const missing: string[] = [];
  if (!project.startDate || (!project.endDateOngoing && (!project.endDate || project.endDate < project.startDate))) missing.push(t("crm.day.period"));
  if (!home.ownerId) missing.push(t("crm.day.owner"));
  if (!home.beds || home.beds < (project.bedsFrom ?? project.persons ?? 1)) missing.push(t("crm.day.beds"));
  if (!(match.imageCount > 0)) missing.push(t("crm.day.photos"));
  if (!((match.offerRentOut ?? match.kalkyl?.[0]?.rentOut ?? match.propertyRentOut ?? 0) > 0)) missing.push(t("crm.day.price"));
  const waiting: string[] = [];
  if (home.status !== "available" || !home.moveInFrom) waiting.push(t("crm.day.availability"));
  if (!match.landlordSignedAt) waiting.push(t("crm.day.terms"));
  if (missing.length) return state("missing", [...missing, ...waiting]);
  if (waiting.length) return state("wait", waiting);
  return state("ready");
}
