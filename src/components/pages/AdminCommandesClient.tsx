"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { BADGE_STATUT, dateHeure, prix } from "@/lib/format";
import { LIBELLE_MODE, LIBELLE_STATUT, STATUTS, statutSuivant, type Statut } from "@/lib/commande";
import type { Commande } from "@/lib/types";
import { Badge, Chargement, Erreur, Vide, ui } from "@/components/ui";

const INTERVALLE = 5000;

export default function AdminCommandesClient() {
  const [commandes, setCommandes] = useState<Commande[] | null>(null);
  const [filtre, setFiltre] = useState<string>("TOUTES");
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState<number | null>(null);

  const charger = useCallback(async () => {
    try {
      setCommandes(await api<Commande[]>("/api/orders"));
      setErreur("");
    } catch (e) {
      setErreur((e as Error).message);
    }
  }, []);

  // Mise à jour automatique toutes les 5 secondes
  useEffect(() => {
    charger();
    const m = setInterval(charger, INTERVALLE);
    return () => clearInterval(m);
  }, [charger]);

  async function avancer(c: Commande) {
    const suivant = statutSuivant(c.statut);
    if (!suivant) return;
    setEnCours(c.id);
    try {
      await api(`/api/orders/${c.id}/status`, { method: "PATCH", body: JSON.stringify({ statut: suivant }) });
      await charger();
    } catch (e) {
      setErreur((e as Error).message);
      await charger();
    } finally {
      setEnCours(null);
    }
  }

  if (!commandes && !erreur) return <Chargement />;
  const nb = (s: string) => (commandes ?? []).filter((c) => c.statut === s).length;
  const visibles = (commandes ?? []).filter((c) => filtre === "TOUTES" || c.statut === filtre);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[["TOUTES", `Toutes (${commandes?.length ?? 0})`], ...STATUTS.map((s) => [s, `${LIBELLE_STATUT[s]} (${nb(s)})`])].map(([valeur, label]) => (
          <button key={valeur} onClick={() => setFiltre(valeur)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${filtre === valeur ? "bg-[#7B5EC9] text-white" : "bg-white text-[#5A4490] hover:bg-[#F3EEFF]"}`}>
            {label}
          </button>
        ))}
      </div>
      <Erreur message={erreur} />
      {visibles.length === 0 && <Vide>Aucune commande dans cette catégorie.</Vide>}
      <div className="grid gap-4 md:grid-cols-2">
        {visibles.map((c) => {
          const suivant = statutSuivant(c.statut);
          return (
            <article key={c.id} className={`${ui.carte} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#3B2A55]">Commande n°{c.id} · {c.client.nom}</h2>
                <Badge className={BADGE_STATUT[c.statut]}>{LIBELLE_STATUT[c.statut as Statut]}</Badge>
              </div>
              <p className="text-sm text-[#5A4490]">{dateHeure(c.dateCreation)} · {LIBELLE_MODE[c.mode]}</p>
              <ul className="space-y-1 text-[#3B2A55]">
                {c.items.map((l) => (
                  <li key={l.id}>
                    <span className="font-semibold">{l.quantite} × {l.nom}</span>
                    {l.personnalisee && <span className="text-sm text-[#5A4490]"> : {l.ingredients.map((i) => i.nom).join(", ")}</span>}
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-[#E6DCF2] pt-3">
                <span className="text-lg font-bold text-[#D93F7E]">{prix(c.total)}</span>
                {suivant ? (
                  <button onClick={() => avancer(c)} disabled={enCours === c.id} className={ui.bouton}>
                    {enCours === c.id ? "…" : `Passer à : ${LIBELLE_STATUT[suivant]}`}
                  </button>
                ) : (
                  <span className="text-sm font-semibold text-[#5A4490]">Terminée</span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}