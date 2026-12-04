import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Titre } from "@/components/ui";
import MenuClient from "@/components/pages/MenuClient";

export default async function Page() {
  const user = await requirePage(["CLIENT"]);
  return (
    <AppShell user={user}>
      <Titre titre="Le menu" sous="Choisis une crêpe, les allergènes sont signalés selon ton profil." />
      <MenuClient />
    </AppShell>
  );
}