import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePage } from "@/lib/page-guard";
import AppShell from "@/components/AppShell";
import { Badge, ui } from "@/components/ui";
import { BADGE_STATUT, dateHeure, prix } from "@/lib/format";
import { LIBELLE_STATUT, type Statut } from "@/lib/commande";

const RACCOURCIS = [
  { href: "/composer", titre: "Composer ma crêpe", texte: "Base, garnitures, recommandations selon tes goûts.", couleur: "from-[#F9B4D0] to-[#E3D4F7]" },
  { href: "/menu", titre: "Voir le menu", texte: "Nos crêpes, avec les allergènes signalés.", couleur: "from-[#E3D4F7] to-[#C9E2FA]" },
  { href: "/commandes", titre: "Mes commandes", texte: "Suivi en direct et historique.", couleur: "from-[#C9E2FA] to-[#F9B4D0]" },
  { href: "/profil", titre: "Mon profil alimentaire", texte: "Tes allergies et tes préférences.", couleur: "from-[#F9B4D0] to-[#C9E2FA]" },
];

export default async function DashboardPage() {
  // Un administrateur est renvoyé vers /admin ; un visiteur sans session vers /login
  const user = await requirePage(["CLIENT"]);
  const derniere = await prisma.order.findFirst({
    where: { userId: user.id },
    orderBy: { dateCreation: "desc" },
    select: { id: true, statut: true, total: true, dateCreation: true },
  });

  return (
    <AppShell user={user}>
      <h1 className="text-3xl font-bold text-[#3B2A55]">Bonjour {user.nom} !</h1>
      <p className="mb-6 mt-1 text-[#5A4490]">Qu&apos;est-ce qui te ferait plaisir aujourd&apos;hui ?</p>

      {derniere && (
        <Link href={`/commandes/${derniere.id}`} className={`${ui.carte} mb-6 flex flex-wrap items-center justify-between gap-3 transition hover:shadow-xl`}>
          <div>
            <p className="text-sm font-semibold text-[#5A4490]">Ma dernière commande · {dateHeure(derniere.dateCreation)}</p>
            <p className="text-lg font-bold text-[#3B2A55]">Commande n°{derniere.id} · {prix(derniere.total)}</p>
          </div>
          <Badge className={BADGE_STATUT[derniere.statut]}>{LIBELLE_STATUT[derniere.statut as Statut]}</Badge>
        </Link>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {RACCOURCIS.map((r) => (
          <Link key={r.href} href={r.href} className={`rounded-3xl bg-gradient-to-br ${r.couleur} p-6 shadow-lg shadow-[#C9A8F0]/25 transition hover:-translate-y-0.5`}>
            <h2 className="text-xl font-bold text-[#3B2A55]">{r.titre}</h2>
            <p className="mt-1 text-[#4A3A6B]">{r.texte}</p>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}