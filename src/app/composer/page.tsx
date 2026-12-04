import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Titre } from "@/components/ui";
import ComposerClient from "@/components/pages/ComposerClient";

export default async function Page() {
  const user = await requirePage(["CLIENT"]);
  return (
    <AppShell user={user}>
      <Titre titre="Composer ma crêpe" sous="Choisis ta base et tes garnitures, ou laisse-nous te conseiller." />
      <ComposerClient />
    </AppShell>
  );
}