"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { BADGE_STATUT, dateHeure, prix } from "@/lib/format";
import { LIBELLE_MODE, LIBELLE_STATUT, STATUTS, type Statut } from "@/lib/commande";
import type { Commande } from "@/lib/types";
import { Badge, Chargement, Erreur, ui } from "@/components/ui";

const INTERVALLE = 5000; // le suivi se met à jour toutes les 5 secondes

export default function SuiviClient({ id }: { id: number }) {
  const [commande, setCommande] = useState<Commande | null>(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    let actif = true;
    let minuteur: ReturnType<typeof setTimeout>;
    async function charger() {
      try {
        const c = await api<Commande>(`/api/orders/${id}`);
        if (!actif) return;
        setCommande(c);
        setErreur("");
        if (c.statut !== "TERMINEE") minuteur = setTimeout(charger, INTERVALLE);
      } catch (e) {
        if (!actif) return;
        setErreur((e as Error).message);
        minuteur = setTimeout(charger, INTERVALLE * 2);
      }
    }
    charger();
    return () => { actif = false; clearTimeout(minuteur); };
  }, [id]);

  if (!commande && !erreur) return <Chargement />;
  if (!commande) return <div className="space-y-4"><Erreur message={erreur} /><Link href="/commandes" className={ui.boutonLeger}>Mes commandes</Link></div>;

  const etape = STATUTS.indexOf(commande.statut as Statut);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className={`${ui.carte} space-y-6`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold text-[#3B2A55]">Commande n°{commande.id}</h2>
          <Badge className={BADGE_STATUT[commande.statut]}>{LIBELLE_STATUT[commande.statut as Statut]}</Badge>
        </div>

        <ol className="grid grid-cols-4 gap-2" aria-label="Avancement de la commande">
          {STATUTS.map((s, i) => (
            <li key={s} className="text-center">
              <div className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${i <= etape ? "bg-[#D93F7E] text-white" : "bg-[#F0E8F8] text-[#9A8BB5]"}`}>
                {i < etape ? "✓" : i + 1}
              </div>
              <p className={`mt-1 text-xs font-semibold ${i <= etape ? "text-[#3B2A55]" : "text-[#9A8BB5]"}`}>{LIBELLE_STATUT[s]}</p>
            </li>
          ))}
        </ol>
        {commande.statut === "PRETE" && <p className="rounded-xl bg-[#D9F5E3] px-4 py-3 text-center font-semibold text-[#1F7A45]">Ta commande est prête !</p>}

        <div className="space-y-2 border-t border-[#E6DCF2] pt-4">
          {commande.items.map((l) => (
            <div key={l.id} className="flex justify-between gap-3 text-[#3B2A55]">
              <div>
                <p className="font-semibold">{l.quantite} × {l.nom}</p>
                {l.personnalisee && <p className="text-sm text-[#5A4490]">{l.ingredients.map((i) => i.nom).join(" · ")}</p>}
              </div>
              <span>{prix(l.prixUnitaire * l.quantite)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-[#E6DCF2] pt-3 text-lg font-bold text-[#3B2A55]">
            <span>Total</span><span className="text-[#D93F7E]">{prix(commande.total)}</span>
          </div>
        </div>
        <p className="text-sm text-[#5A4490]">
          {LIBELLE_MODE[commande.mode]} · passée le {dateHeure(commande.dateCreation)} · mise à jour à {dateHeure(commande.dateMiseAJour)}
        </p>
        <Erreur message={erreur} />
      </section>
      <div className="text-center"><Link href="/commandes" className={ui.boutonLeger}>Toutes mes commandes</Link></div>
    </div>
  );
}