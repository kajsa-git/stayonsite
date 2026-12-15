import { ContractsView } from "@/components/crm/contracts/ContractsView";

type Query = { avtal?: string; ownerId?: string; propertyId?: string; contactId?: string; planId?: string };

export default async function ContractsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const { avtal, ownerId, contactId, propertyId, planId } = await searchParams;
  const prefill = typeof ownerId === "string" && !contactId && !planId
    ? { ownerId, ...(typeof propertyId === "string" ? { propertyId } : {}) }
    : typeof contactId === "string" && !ownerId && !planId ? { contactId }
    : typeof planId === "string" && !ownerId && !contactId ? { planId } : undefined;
  return <ContractsView id={typeof avtal === "string" ? avtal : undefined} prefill={prefill} />;
}
