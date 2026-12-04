import Link from "next/link";
import { requirePage } from "@/lib/page-guard";
import { calculerStats } from "@/lib/stats";
import { calculerML } from "@/lib/ml";
import AppShell from "@/components/AppShell";
import { Badge, Titre, ui } from "@/components/ui";
import { BADGE_STATUT, dateHeure, prix } from "@/lib/format";
import { LIBELLE_STATUT, STATUTS, type Statut } from "@/lib/commande";

function Indicateur({ titre, valeur, aide }: { titre: string; valeur: string | number; aide?: string }) {
  return (
    <div className={ui.carte}>
      <p className="text-sm font-semibold text-[#5A4490]">{titre}</p>
      <p className="mt-1 text-3xl font-bold text-[#3B2A55]">{valeur}</p>
      {aide && <p className="mt-1 text-xs text-[#5A4490]">{aide}</p>}
    </div>
  );
}

function Barre({ libelle, valeur, max, couleur = "bg-[#D93F7E]", suffixe = "" }: { libelle: string; valeur: number; max: number; couleur?: string; suffixe?: string }) {
  const pourcent = max > 0 ? Math.max(valeur > 0 ? 4 : 0, Math.round((valeur / max) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm text-[#3B2A55]"><span>{libelle}</span><span className="font-semibold">{valeur}{suffixe}</span></div>
      <div className="h-3 rounded-full bg-[#F0E8F8]"><div className={`h-3 rounded-full ${couleur}`} style={{ width: `${pourcent}%` }} /></div>
    </div>
  );
}

const pct = (n: number) => `${Math.round(n * 1000) / 10} %`;

export default async function AdminPage() {
  const user = await requirePage(["ADMIN"]);
  // Tous les chiffres sont calculés ici, côté serveur, à partir de la base
  const [stats, ml] = await Promise.all([calculerStats(), calculerML()]);

  const maxJour = Math.max(1, ...stats.parJour.map((j) => j.commandes));
  const maxCrepe = Math.max(1, ...stats.topCrepes.map((c) => c.quantite));
  const maxIng = Math.max(1, ...stats.topIngredients.map((c) => c.quantite));
  const urgents = ml.prevision.ingredients.filter((p) => p.joursRestants !== null).slice(0, 5);

  return (
    <AppShell user={user}>
      <Titre titre="Tableau de bord" sous="Les chiffres sont calculés en direct à partir des commandes." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Indicateur titre="Commandes (total)" valeur={stats.totalCommandes} />
        <Indicateur titre="Commandes (30 derniers jours)" valeur={stats.commandes30j} />
        <Indicateur titre="Chiffre d'affaires" valeur={prix(stats.chiffreAffaires)} />
        <Indicateur titre="Clients inscrits" valeur={stats.clients} />
      </div>

      {stats.alertes.length > 0 && (
        <Link href="/admin/stock" className="mt-5 block rounded-2xl bg-[#FDE7EF] p-4 text-[#B0245C]">
          <p className="font-bold">Stock faible : {stats.alertes.length} ingrédient{stats.alertes.length > 1 ? "s" : ""}</p>
          <p className="text-sm">{stats.alertes.map((a) => `${a.nom} (${a.quantiteStock}/${a.seuilAlerte})`).join(" · ")}</p>
        </Link>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className={`${ui.carte} space-y-3`}>
          <h2 className="text-lg font-bold text-[#3B2A55]">Commandes des 7 derniers jours</h2>
          {stats.parJour.map((j) => (
            <Barre key={j.date} libelle={new Date(j.date).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })} valeur={j.commandes} max={maxJour} couleur="bg-[#7B5EC9]" />
          ))}
        </section>
        <section className={`${ui.carte} space-y-3`}>
          <h2 className="text-lg font-bold text-[#3B2A55]">Commandes par statut</h2>
          <div className="grid grid-cols-2 gap-3">
            {STATUTS.map((s) => (
              <Link key={s} href="/admin/commandes" className="rounded-2xl bg-[#FBF8FE] p-4">
                <Badge className={BADGE_STATUT[s]}>{LIBELLE_STATUT[s as Statut]}</Badge>
                <p className="mt-2 text-2xl font-bold text-[#3B2A55]">{stats.parStatut[s]}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className={`${ui.carte} space-y-3`}>
          <h2 className="text-lg font-bold text-[#3B2A55]">Crêpes les plus demandées</h2>
          {stats.topCrepes.length === 0 && <p className="text-sm text-[#5A4490]">Pas encore de commande.</p>}
          {stats.topCrepes.map((c) => <Barre key={c.nom} libelle={c.nom} valeur={c.quantite} max={maxCrepe} />)}
        </section>
        <section className={`${ui.carte} space-y-3`}>
          <h2 className="text-lg font-bold text-[#3B2A55]">Ingrédients les plus utilisés</h2>
          {stats.topIngredients.length === 0 && <p className="text-sm text-[#5A4490]">Pas encore de commande.</p>}
          {stats.topIngredients.map((c) => <Barre key={c.nom} libelle={c.nom} valeur={c.quantite} max={maxIng} couleur="bg-[#5AA2E8]" />)}
        </section>
      </div>

      <section className={`${ui.carte} mt-5 overflow-x-auto`}>
        <h2 className="mb-3 text-lg font-bold text-[#3B2A55]">Dernières commandes</h2>
        <table className="w-full min-w-[520px] text-left text-sm text-[#3B2A55]">
          <thead className="text-[#5A4490]"><tr><th className="py-2">N°</th><th>Client</th><th>Date</th><th>Statut</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {stats.dernieresCommandes.map((c) => (
              <tr key={c.id} className="border-t border-[#F0E8F8]">
                <td className="py-2 font-semibold">{c.id}</td><td>{c.client}</td><td>{dateHeure(c.dateCreation)}</td>
                <td><Badge className={BADGE_STATUT[c.statut]}>{LIBELLE_STATUT[c.statut as Statut]}</Badge></td>
                <td className="text-right font-semibold">{prix(c.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <h2 className="mb-1 mt-10 text-2xl font-bold text-[#3B2A55]">Intelligence artificielle (machine learning)</h2>
      <p className="mb-4 text-[#5A4490]">Trois modules apprennent des données pour aider la crêperie et les clients.</p>
      <div className="grid gap-5 lg:grid-cols-3">
        <section className={`${ui.carte} space-y-3`}>
          <Badge className="bg-[#E3D4F7] text-[#5A4490]">M1 · Comprendre les phrases</Badge>
          <p className="text-sm text-[#3B2A55]">Un classifieur <strong>Naive Bayes</strong> devine le goût et la légèreté demandés dans la phrase d&apos;un client.</p>
          <Barre libelle="Goût (sucré, salé, neutre)" valeur={Math.round(ml.intention.type.exactitude * 1000) / 10} max={100} suffixe=" %" />
          <Barre libelle="Légèreté (léger, copieux, neutre)" valeur={Math.round(ml.intention.legerete.exactitude * 1000) / 10} max={100} suffixe=" %" />
          <p className="text-xs text-[#5A4490]">Exactitude sur des phrases de test. Référence en répondant toujours pareil : {pct(ml.intention.type.reference)} et {pct(ml.intention.legerete.reference)}.</p>
        </section>
        <section className={`${ui.carte} space-y-3`}>
          <Badge className="bg-[#FAD1E2] text-[#B0245C]">M2 · Ce qui se commande ensemble</Badge>
          <p className="text-sm text-[#3B2A55]">Règles d&apos;association apprises sur {ml.associations.transactions} lignes de commande.</p>
          {ml.associations.regles.length === 0 && <p className="text-sm text-[#5A4490]">Pas assez de commandes pour apprendre.</p>}
          <ul className="space-y-2 text-sm text-[#3B2A55]">
            {ml.associations.regles.slice(0, 5).map((r) => (
              <li key={`${r.si}-${r.alors}`}>
                <strong>{r.si}</strong> → <strong>{r.alors}</strong>
                <span className="block text-xs text-[#5A4490]">confiance {pct(r.confiance)} · lift {r.lift.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className={`${ui.carte} space-y-3`}>
          <Badge className="bg-[#CFE6FA] text-[#2B6CB0]">M3 · Prévision de la demande</Badge>
          <p className="text-sm text-[#3B2A55]">Une <strong>régression linéaire</strong> prévoit la consommation et les ruptures.</p>
          <ul className="space-y-1 text-sm text-[#3B2A55]">
            {urgents.map((p) => (
              <li key={p.id} className="flex justify-between gap-2"><span>{p.nom}</span><span className="font-semibold">rupture dans ~{p.joursRestants} j</span></li>
            ))}
          </ul>
          {ml.prevision.erreurModele !== null && (
            <p className="text-xs text-[#5A4490]">Erreur moyenne sur 7 jours : {ml.prevision.erreurModele} par jour, contre {ml.prevision.erreurReference} avec une simple moyenne.</p>
          )}
          <Link href="/admin/stock" className="text-sm font-semibold text-[#7B5EC9] underline">Voir les quantités conseillées</Link>
        </section>
      </div>
    </AppShell>
  );
}