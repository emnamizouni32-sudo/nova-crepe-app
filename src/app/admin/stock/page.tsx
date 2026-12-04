import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Titre } from "@/components/ui";
import AdminStockClient from "@/components/pages/AdminStockClient";

export default async function Page() {
  const user = await requirePage(["ADMIN"]);
  return (
    <AppShell user={user}>
      <Titre titre="Stock" sous="Ingrédients, alertes, réapprovisionnement et prévisions." />
      <AdminStockClient />
    </AppShell>
  );
}