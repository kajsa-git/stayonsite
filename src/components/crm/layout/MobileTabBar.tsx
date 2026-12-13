"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { NewCompanyModal } from "@/components/crm/company/NewCompanyModal";
import { useQueueCounts } from "@/hooks/crm/useQueueCounts";
import { ProfitCalculatorDialog } from "@/components/crm/ProfitCalculatorDialog";
import { Calculator, LogOut, type LucideIcon, Menu, Plus } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { useRecent } from "@/lib/crm/recent";
import { MORE_NAV, PRIMARY_NAV, GUIDE_ITEM, RECENT_ICON, isNavActive } from "./nav";
import { t } from "@/data/crm-translations";

type Tab = { label: string; icon: LucideIcon; href?: string; exact?: boolean; action?: "more" };

const TABS: Tab[] = [
  ...PRIMARY_NAV,
  { label: t("crm.day.more"), icon: Menu, action: "more" },
];

// App-lik flikrad i botten, bara på mobil (md:hidden). Skalet renderas i den
// skyddade CRM-layouten; "Mer" rymmer det som inte får plats som egen flik.
export function MobileTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const { counts } = useQueueCounts();
  const { data: session } = useSession();
  const recent = useRecent();
  const [moreOpen, setMoreOpen] = useState(false);
  const [showNewCompany, setShowNewCompany] = useState(false);
  const [showCalc, setShowCalc] = useState(false);

  // Flyttar bor inne i "Mer" → flagga flikens prick när det finns något att hantera.
  const morePending = counts.moveSchedule > 0;

  const isActive = (tab: Tab) => tab.action === "more"
    ? [...MORE_NAV, GUIDE_ITEM].some(i => isNavActive(i, pathname))
    : PRIMARY_NAV.some(i => i.href === tab.href && isNavActive(i, pathname));

  function go(href: string) {
    setMoreOpen(false);
    router.push(href);
  }

  return (
    <>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 flex border-t bg-white pb-[env(safe-area-inset-bottom)]">
        {TABS.map((tab) => {
          const active = isActive(tab);
          const Icon = tab.icon;
          return (
            <button
              key={tab.label}
              onClick={() => (tab.action === "more" ? setMoreOpen(true) : go(tab.href!))}
              aria-current={active ? "page" : undefined}
              className={`relative min-w-0 flex-1 flex flex-col items-center justify-center gap-0.5 h-14 text-[clamp(8px,2.4vw,11px)] font-medium transition-colors ${
                active ? "text-[#ff6300]" : "text-nordic-500 hover:text-nordic-800"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="crm-tab-active"
                  transition={{ type: "spring", stiffness: 520, damping: 40 }}
                  className="absolute top-0 inset-x-5 h-[3px] rounded-b-full bg-[#ff6300]"
                />
              )}
              <motion.span whileTap={{ scale: 0.88 }} className="flex flex-col items-center gap-0.5">
                <Icon className="h-5 w-5" />
                {tab.label}
              </motion.span>
              {tab.action === "more" && morePending && (
                <span className="absolute top-2 right-1/2 translate-x-3 h-2 w-2 rounded-full bg-[#ff6300]" />
              )}
            </button>
          );
        })}
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="right" className="w-72 overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Meny</SheetTitle>
          </SheetHeader>

          <div className="mt-4 space-y-1">
            {[...MORE_NAV, GUIDE_ITEM].map(item => (
              <MoreLink key={item.href} label={item.label} icon={item.icon}
                badge={item.badge ? counts[item.badge] : 0} onClick={() => go(item.href)} />
            ))}
            <MoreLink label="Vinstkalkylator" icon={Calculator} onClick={() => { setMoreOpen(false); setShowCalc(true); }} />
          </div>

          {recent.length > 0 && (
            <div className="mt-5 border-t pt-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Senast besökta</p>
              <div className="space-y-1">
                {recent.slice(0, 5).map((r) => (
                  <MoreLink key={r.href} label={r.label} icon={RECENT_ICON[r.kind]} onClick={() => go(r.href)} />
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 border-t pt-4 space-y-3">
            <button
              onClick={() => { setMoreOpen(false); setShowNewCompany(true); }}
              className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-md bg-[#ff6300] text-white text-sm font-medium hover:bg-[#e65800] transition-colors"
            >
              <Plus className="h-4 w-4" /> Ny kund
            </button>
            {session?.user?.name && (
              <p className="text-xs text-muted-foreground text-center">{session.user.name}</p>
            )}
            <button
              onClick={() => signOut({ callbackUrl: "/crm/login" })}
              className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-md border border-input text-sm hover:bg-muted transition-colors"
            >
              <LogOut className="h-4 w-4" /> Logga ut
            </button>
          </div>
        </SheetContent>
      </Sheet>

      <NewCompanyModal open={showNewCompany} onClose={() => setShowNewCompany(false)} />
      <ProfitCalculatorDialog open={showCalc} onOpenChange={setShowCalc} />
    </>
  );
}

function MoreLink({
  label,
  onClick,
  badge,
  icon: Icon,
}: {
  label: string;
  onClick: () => void;
  badge?: number;
  icon?: LucideIcon;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2 px-2 py-2.5 rounded-md text-sm text-nordic-800 hover:bg-nordic-100 transition-colors"
    >
      {Icon && <Icon className="h-4 w-4 text-nordic-500" />}
      <span className="flex-1 text-left truncate">{label}</span>
      {badge != null && badge > 0 && (
        <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff6300] text-white text-[10px] font-bold tabular-nums">
          {badge}
        </span>
      )}
    </button>
  );
}
