import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Titre } from "@/components/ui";
import PanierClient from "@/components/pages/PanierClient";

export default async function Page() {
  const user = await requirePage(["CLIENT"]);
  return (
    <AppShell user={user}>
      <Titre titre="Mon panier" sous="Vérifie ta commande avant de la valider." />
      <PanierClient />
    </AppShell>
  );
}