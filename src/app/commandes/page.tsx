import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Titre } from "@/components/ui";
import CommandesClient from "@/components/pages/CommandesClient";

export default async function Page() {
  const user = await requirePage(["CLIENT"]);
  return (
    <AppShell user={user}>
      <Titre titre="Mes commandes" sous="Retrouve ton historique et recommande en un clic." />
      <CommandesClient />
    </AppShell>
  );
}