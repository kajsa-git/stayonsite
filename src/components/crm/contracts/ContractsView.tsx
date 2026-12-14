"use client";

import { ArrowLeft, ChevronRight, ExternalLink, FileSignature, FolderDown, FolderOpen, Plus, RefreshCw, Search } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { toast, Toaster } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { t } from "@/data/crm-translations";
import type { Contract, ContractState, Person } from "@/lib/crm/contracts/types";
import { crmErrorMessage, crmFetchJson, swrFetcher } from "@/lib/crm/fetcher";
import { ContractDetail } from "./ContractDetail";
import { BackupDialog } from "./BackupDialog";
import { DraftDialog } from "./DraftDialog";
import { contractUrl, dateTime, endpoint, signatureCount, Status, workspace } from "./presentation";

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

type Props = { id?: string; prefill?: { ownerId: string } | { contactId: string } };

export function ContractsView({ id, prefill }: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const [editor, setEditor] = useState<{ draft?: Contract; copyFrom?: Contract } | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(filters[0]);
  const [backup, setBackup] = useState<Pick<Contract, "id" | "title">[] | null>(null);
  const { data, error, mutate, isValidating } = useSWR<{ contracts: Contract[]; archiveUrl?: string }>(
    session?.user?.id ? [endpoint, session.user.id] : null, () => swrFetcher(endpoint),
    { refreshInterval: editor || prefill ? 0 : 60_000, revalidateOnFocus: !prefill, revalidateOnReconnect: !prefill, shouldRetryOnError: false },
  );
  const source = prefill && !id ? endpoint + "?" + new URLSearchParams(prefill) : null;
  const recipient = useSWR<{ person: Person }>(
    source && session?.user?.id ? [source, session.user.id] : null,
    () => crmFetchJson<{ person: Person }>(source!, { cache: "no-store" }),
    { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false, dedupingInterval: 0 },
  );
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
    else if (source) router.replace(contractUrl(contract.id));
    else if (contract.id !== id) router.push(contractUrl(contract.id));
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
            <p className="mt-1 text-sm text-muted-foreground">Förbered avtal, följ underskrifter och hämta signerade PDF:er.</p>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button aria-label="Uppdatera avtal" title="Uppdatera avtal" variant="outline" size="icon"
            disabled={isValidating} onClick={() => void mutate()}>
            <RefreshCw className={isValidating ? "animate-spin" : ""} />
          </Button>
          {!id && !source && <Button onClick={() => setEditor({})} disabled={!data || !!error}><Plus />Nytt avtal</Button>}
        </div>
      </div>
      {source ? (
        recipient.error || error ? (
          <Alert variant="destructive">
            <AlertDescription>{crmErrorMessage(recipient.error ?? error)}</AlertDescription>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void (recipient.error ? recipient.mutate() : mutate())}>Försök igen</Button>
              <Button variant="outline" size="sm" onClick={() => router.replace(workspace)}>Till alla avtal</Button>
            </div>
          </Alert>
        ) : !data || !recipient.data || recipient.isValidating ? (
          <Skeleton className="h-52 w-full" aria-label="Hämtar mottagare" />
        ) : (
          <DraftDialog key={source} person={recipient.data.person} user={session?.user}
            prefillParty={prefill && "ownerId" in prefill ? "landlord" : "tenant"}
            onClose={() => router.replace(workspace)} onSaved={contract => {
              update(contract);
              toast.success("Utkastet är sparat. Inget har skickats.");
            }} />
        )
      ) : error ? (
        <Alert variant="destructive"><AlertDescription>{crmErrorMessage(error)}</AlertDescription>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void mutate()}>Försök igen</Button>
        </Alert>
      ) : !data ? (
        <Skeleton className="h-52 w-full" aria-label="Hämtar avtal" />
      ) : id ? (
        current ? <ContractDetail key={current.id} contract={current} onEdit={() => setEditor({ draft: current })}
          onCopy={() => setEditor({ copyFrom: current })}
          onChange={update} refresh={() => void mutate()} />
          : <Alert><AlertDescription>Avtalet finns inte här. Kontrollera att du är inloggad med rätt konto.</AlertDescription></Alert>
      ) : !contracts.length ? (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon"><FileSignature /></EmptyMedia>
            <EmptyTitle>Skriv avtalet här eller ladda upp en PDF</EmptyTitle>
            <EmptyDescription>
              Lägg till dem som ska signera, även dig själv om du är part. Du får granska avtalet och varje mejl innan du skickar.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => setEditor({})} variant="outline"><FileSignature />Skapa första utkastet</Button>
          </EmptyContent>
        </Empty>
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
                      <p className="truncate">{c.signers.map(s => s.name).join(", ")}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.completedAt ? "Färdigt " + dateTime(c.completedAt)
                          : c.status === "pending" && c.expiresAt ? "Signera senast " + dateTime(c.expiresAt)
                          : "Skapat " + dateTime(c.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-start">
                      <Status contract={c} />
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
        onSaved={contract => {
          setEditor(null);
          update(contract);
          toast.success("Utkastet är sparat. Inget har skickats.");
        }} />}
    </div>
  );
}
