import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Titre } from "@/components/ui";
import AdminMenuClient from "@/components/pages/AdminMenuClient";

export default async function Page() {
  const user = await requirePage(["ADMIN"]);
  return (
    <AppShell user={user}>
      <Titre titre="Menu des crêpes" sous="Ajoute, modifie ou retire des crêpes du menu." />
      <AdminMenuClient />
    </AppShell>
  );
}