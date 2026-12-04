import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Titre } from "@/components/ui";
import ProfilClient from "@/components/pages/ProfilClient";

export default async function Page() {
  const user = await requirePage(["CLIENT"]);
  return (
    <AppShell user={user}>
      <Titre titre="Mon profil alimentaire" sous="Tes allergies et tes goûts servent à te proposer les bonnes crêpes." />
      <ProfilClient />
    </AppShell>
  );
}