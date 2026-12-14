import {
  BarChart3,
  BookOpen,
  Building2,
  ClipboardList,
  CalendarDays,
  FileSignature,
  FileText,
  Home,
  KeyRound,
  LayoutDashboard,
  MessagesSquare,
  type LucideIcon,
  Search,
  Truck,
} from "lucide-react";
import { t } from "@/data/crm-translations";
import type { RecentKind } from "@/lib/crm/recent";

export type QueueCountKey = "followUps" | "moveSchedule";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  /** Tangent efter "g" — t.ex. g d = Min dag. */
  key: string;
  /** Räknare från useQueueCounts som visas som badge. */
  badge?: QueueCountKey;
  /** Andra sökvägar som hör till samma sektion (detaljsidor). */
  also?: string[];
}

// En enda källa för CRM:ets navigering — sidomenyn, mobilens "Mer", ⌘K-paletten
// och brödsmulorna läser alla härifrån så att namn och ordning aldrig glider isär.
export const PRIMARY_NAV: NavItem[] = [
  { href: "/crm", label: "Min dag", icon: CalendarDays, exact: true, key: "d", also: ["/crm/work"] },
  { href: "/crm/forfragningar", label: t("crm.day.requests"), icon: ClipboardList, key: "p", also: ["/crm/matching"] },
  { href: "/crm/properties", label: t("crm.day.homes"), icon: Home, key: "o" },
  { href: "/crm/uthyrningar", label: t("crm.day.rentals"), icon: FileText, key: "h" },
];
export const MORE_NAV: NavItem[] = [
  { href: "/crm/avtal", label: "Avtal & signering", icon: FileSignature, key: "k" },
  { href: "/crm/foretag", label: "Företagsbank", icon: Building2, key: "f", also: ["/crm/company"] },
  { href: "/crm/uthyrare", label: "Uthyrare", icon: KeyRound, key: "u" },
  { href: "/crm/flyttar", label: "In- & avflyttningar", icon: Truck, key: "m", badge: "moveSchedule" },
  { href: "/crm/svarsmotor", label: "Svarsmotorn", icon: MessagesSquare, key: "a" },
  { href: "/crm/oversikt", label: "Översikt", icon: LayoutDashboard, key: "i" },
  { href: "/crm/veckorapport", label: "Veckorapport", icon: BarChart3, key: "v" },
  { href: "/crm/sok", label: "Sök", icon: Search, key: "s" },
];
export const GUIDE_ITEM: NavItem = { href: "/crm/guide", label: "Så arbetar vi", icon: BookOpen, key: "g" };

export const ALL_NAV_ITEMS: NavItem[] = [...PRIMARY_NAV, ...MORE_NAV, GUIDE_ITEM];

function matches(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function isNavActive(item: NavItem, pathname: string) {
  if (item.exact ? pathname === item.href : matches(pathname, item.href)) return true;
  return (item.also ?? []).some((p) => matches(pathname, p));
}

export function activeNavItem(pathname: string): NavItem | undefined {
  return ALL_NAV_ITEMS.find((item) => isNavActive(item, pathname));
}

export const RECENT_ICON: Record<RecentKind, LucideIcon> = {
  company: Building2,
  owner: KeyRound,
  property: Home,
  request: ClipboardList,
};
