import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Titre } from "@/components/ui";
import AdminCommandesClient from "@/components/pages/AdminCommandesClient";

export default async function Page() {
  const user = await requirePage(["ADMIN"]);
  return (
    <AppShell user={user}>
      <Titre titre="Commandes" sous="Les commandes arrivent en direct et se mettent à jour toutes les 5 secondes." />
      <AdminCommandesClient />
    </AppShell>
  );
}