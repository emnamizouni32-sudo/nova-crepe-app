import { notFound } from "next/navigation";
import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Titre } from "@/components/ui";
import SuiviClient from "@/components/pages/SuiviClient";

export default async function SuiviPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage(["CLIENT"]);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    <AppShell user={user}>
      <Titre titre="Suivi de ma commande" sous="Cette page se met à jour toute seule." />
      <SuiviClient id={id} />
    </AppShell>
  );
}