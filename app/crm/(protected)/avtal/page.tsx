import { ContractsView } from "@/components/crm/contracts/ContractsView";

type Query = { avtal?: string; ownerId?: string; contactId?: string };

export default async function ContractsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const { avtal, ownerId, contactId } = await searchParams;
  const prefill = typeof ownerId === "string" && !contactId ? { ownerId }
    : typeof contactId === "string" && !ownerId ? { contactId } : undefined;
  return <ContractsView id={typeof avtal === "string" ? avtal : undefined} prefill={prefill} />;
}
