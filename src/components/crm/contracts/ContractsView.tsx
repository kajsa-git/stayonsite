"use client";

import { ArrowLeft, Building2, ChevronRight, ExternalLink, FolderDown, FolderOpen, Home, RefreshCw, Search } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { toast, Toaster } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { t } from "@/data/crm-translations";
import { hasUnfilledFields, type Contract, type ContractState } from "@/lib/crm/contracts/types";
import type { Party } from "@/lib/crm/contracts/terms";
import { lookup } from "./LeaseFields";
import type { LeaseStart } from "./lease";
import { crmErrorMessage, crmFetchJson, swrFetcher } from "@/lib/crm/fetcher";
import { ContractDetail } from "./ContractDetail";
import { ActionDialog } from "./ActionDialog";
import { BackupDialog } from "./BackupDialog";
import { DraftDialog } from "./DraftDialog";
import { contractUrl, dateTime, endpoint, OpeningStatus, signatureCount, Status, WaitingFor, workspace } from "./presentation";

const filters: { title: string; states: ContractState[] }[] = [
  { title: "Alla", states: [] },
  { title: "Utkast", states: ["draft"] },
  { title: "Väntar", states: ["pending"] },
  { title: "Signerade", states: ["completed"] },
  { title: "Övriga", states: ["expired", "revoked", "declined"] },
];

function matches(contract: Contract, query: string) {
  return [contract.title, contract.filename, ...contract.signers.flatMap(s => [s.name, s.email])]
    .some(value => value.toLocaleLowerCase("sv").includes(query));
}

type Props = { id?: string; prefill?: { ownerId: string; propertyId?: string } | { contactId: string } | { planId: string } };

export function ContractsView({ id, prefill }: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const [editor, setEditor] = useState<{ draft?: Contract; copyFrom?: Contract } | null>(null);
  const [review, setReview] = useState<Contract>();
  const [selected, setSelected] = useState<Party>();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(filters[0]);
  const [backup, setBackup] = useState<Pick<Contract, "id" | "title">[] | null>(null);
  const { data, error, mutate, isValidating } = useSWR<{ contracts: Contract[]; archiveUrl?: string }>(
    session?.user?.id ? [endpoint, session.user.id] : null, () => swrFetcher(endpoint),
    { refreshInterval: editor || prefill || selected ? 0 : 60_000, revalidateOnFocus: !prefill, revalidateOnReconnect: !prefill, shouldRetryOnError: false },
  );
  const role = !id && prefill ? ("ownerId" in prefill ? "landlord" : "tenant") : selected;
  const source = role && [role, new URLSearchParams(prefill).toString()].join("?");
  const recipient = useSWR<LeaseStart>(
    source && session?.user?.id ? ["lease", source, session.user.id] : null,
    async () => {
      const party = role!;
      const [templates, options] = await Promise.all([
        crmFetchJson<Record<Party, string>>(endpoint + "/templates", { cache: "no-store" }),
        prefill ? lookup(party, prefill) : [],
      ]);
      if (prefill && !options.length) throw new Error("Hittade ingen aktuell koppling. Välj motpart från Avtal.");
      if (!templates[party]) throw new Error("Kunde inte läsa standardmallen.");
      return { party, template: templates[party], options };
    },
    { revalidateOnMount: true, revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false, dedupingInterval: 0 },
  );
  function closeStart() {
    setSelected(undefined);
    if (prefill) router.replace(workspace);
  }
  const contracts = data?.contracts ?? [];
  const current = contracts.find(c => c.id === id);
  const search = query.trim().toLocaleLowerCase("sv");
  const visible = contracts.filter(c => (!filter.states.length || filter.states.includes(c.status)) && matches(c, search));
  const completed = visible.filter(c => c.status === "completed");

  function update(contract: Contract | null) {
    void mutate(previous => {
      const remaining = previous?.contracts.filter(item => item.id !== (contract?.id ?? id)) ?? [];
      return { ...previous, contracts: contract ? [contract, ...remaining] : remaining };
    }, { revalidate: false });
    if (!contract) router.replace(workspace);
    else if (prefill) router.replace(contractUrl(contract.id));
    else if (contract.id !== id) router.push(contractUrl(contract.id));
  }

  function saved(contract: Contract, reviewNow = false) {
    setSelected(undefined);
    setEditor(null);
    // Review the saved revision directly. An incomplete draft still opens
    // in the details view, which identifies the fields that block sending.
    if (reviewNow && !hasUnfilledFields(contract)) {
      setReview(contract);
    } else {
      update(contract);
      toast.success("Utkastet är sparat. Inget har skickats.");
    }
  }

  function finishReview(contract: Contract | null) {
    setReview(undefined);
    update(contract);
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 md:px-8 md:py-8">
      <Toaster richColors />
      <div className="flex flex-wrap items-center justify-between gap-3">
        {id ? (
          <Button variant="outline" size="sm" asChild><Link href={workspace}><ArrowLeft />Alla avtal</Link></Button>
        ) : (
          <div>
            <h1 className="text-2xl">Avtal &amp; signering</h1>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button aria-label="Uppdatera avtal" title="Uppdatera avtal" variant="outline" size="icon"
            disabled={isValidating} onClick={() => void mutate()}>
            <RefreshCw className={isValidating ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>
      {!id && !prefill && data && !error && <section aria-label="Nytt avtal" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Nytt avtal</h2>
          <Button size="sm" variant="link" onClick={() => setEditor({})}>Egen text eller PDF</Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["landlord", "tenant"] as const).map(party => {
            const owner = party === "landlord";
            const Icon = owner ? Home : Building2;
            return <Button key={party} variant="outline" className="h-auto justify-start gap-3 bg-card p-4 text-left"
              onClick={() => setSelected(party)}>
              <Icon className="size-5" />
              <span className="flex flex-1 flex-col gap-1">
                <span className="text-base font-semibold">{owner ? "Uthyrare" : "Hyresgäst"}</span>
                <span className="font-normal text-muted-foreground">{owner ? "Vi hyr in en bostad" : "Vi hyr ut till ett företag"}</span>
              </span>
              <ChevronRight />
            </Button>;
          })}
        </div>
      </section>}
      {review ? (
        <ActionDialog contract={review} action={{ type: "send" }} onChange={finishReview}
          onClose={() => { finishReview(review); void mutate(); }} refresh={() => void mutate()} />
      ) : source ? (
        recipient.error || error ? (
          <Alert variant="destructive">
            <AlertDescription>{crmErrorMessage(recipient.error ?? error)}</AlertDescription>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void (recipient.error ? recipient.mutate() : mutate())}>Försök igen</Button>
              <Button variant="outline" size="sm" onClick={closeStart}>Till alla avtal</Button>
            </div>
          </Alert>
        ) : !data || !recipient.data || recipient.isValidating ? (
          <Skeleton className="h-52 w-full" aria-label="Hämtar mottagare" />
        ) : (
          <DraftDialog key={source} leaseStart={recipient.data} user={session?.user}
            onClose={closeStart} onSaved={saved} />
        )
      ) : error ? (
        <Alert variant="destructive"><AlertDescription>{crmErrorMessage(error)}</AlertDescription>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void mutate()}>Försök igen</Button>
        </Alert>
      ) : !data ? (
        <Skeleton className="h-52 w-full" aria-label="Hämtar avtal" />
      ) : id ? (
        current ? <ContractDetail key={current.id} contract={current} userEmail={session?.user?.email} onEdit={() => setEditor({ draft: current })}
          onCopy={() => setEditor({ copyFrom: current })}
          onChange={update} refresh={() => void mutate()} />
          : <Alert><AlertDescription>Avtalet finns inte här. Kontrollera att du är inloggad med rätt konto.</AlertDescription></Alert>
      ) : !contracts.length ? (
        <p className="text-sm text-muted-foreground">Dina utkast och skickade avtal visas här.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ToggleGroup type="single" variant="outline" size="sm" aria-label="Filtrera avtal" value={filter.title}
              onValueChange={value => setFilter(filters.find(f => f.title === value) ?? filters[0])}
              className="flex-wrap justify-start">
              {filters.map(f => (
                <ToggleGroupItem key={f.title} value={f.title} className="gap-1.5">
                  {f.title}<span className="text-xs tabular-nums">
                    {f.states.length ? contracts.filter(c => f.states.includes(c.status)).length : contracts.length}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {completed.length > 0 && <Button size="sm" variant="outline"
              onClick={() => setBackup(completed.map(({ id, title }) => ({ id, title })))}>
              <FolderDown />{t("crm.backup.open")} ({completed.length})
            </Button>}
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-3 size-5 text-muted-foreground" />
              <Input type="search" className="pl-10" aria-label="Sök avtal" placeholder="Sök avtal, namn eller e-post"
                value={query} onChange={event => setQuery(event.target.value)} />
            </div>
          </div>
          {!visible.length ? (
            <Empty className="border bg-card">
              <EmptyHeader><EmptyTitle>Inga avtal matchar</EmptyTitle></EmptyHeader>
              <EmptyContent><Button variant="outline" onClick={() => { setQuery(""); setFilter(filters[0]); }}>Visa alla avtal</Button></EmptyContent>
            </Empty>
          ) : (
            <ul className="divide-y overflow-hidden rounded-lg border bg-card shadow-sm">
              {visible.map(c => (
                <li key={c.id}>
                  <Link href={contractUrl(c.id)} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-4 text-sm hover:bg-muted sm:grid-cols-[minmax(0,1fr)_13rem_auto] sm:gap-5 sm:p-5">
                    <div className="flex min-w-0 flex-col gap-1">
                      <h2 className="truncate text-base">{c.title}</h2>
                      {c.status === "pending" ? <WaitingFor signers={c.signers} />
                        : <p className="truncate">{c.signers.map(s => s.name).join(", ")}</p>}
                      <p className="text-xs text-muted-foreground">
                        {c.completedAt ? "Färdigt " + dateTime(c.completedAt)
                          : c.status === "pending" && c.expiresAt ? "Signera senast " + dateTime(c.expiresAt)
                          : "Skapat " + dateTime(c.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-start">
                      <Status contract={c} />
                      {c.status !== "draft" && c.status !== "completed" && <OpeningStatus signers={c.signers} />}
                      {c.status === "pending" && <span className="text-xs text-muted-foreground">{signatureCount(c)}</span>}
                    </div>
                    <ChevronRight className="col-start-2 row-start-1 row-end-3 size-5 text-muted-foreground sm:col-start-3 sm:row-end-2" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {!id && data?.archiveUrl && (
        <a href={data.archiveUrl} target="_blank" rel="noopener noreferrer"
          className="flex w-fit items-center gap-2 text-sm text-muted-foreground underline-offset-4 hover:underline">
          <FolderOpen className="size-4" />GetAccept-arkivet i Google Drive<ExternalLink className="size-3.5" />
        </a>
      )}
      {backup && <BackupDialog items={backup} onClose={() => setBackup(null)} />}
      {editor && <DraftDialog draft={editor.draft} copyFrom={editor.copyFrom} user={session?.user} onClose={() => setEditor(null)}
        onSaved={saved} />}
    </div>
  );
}
