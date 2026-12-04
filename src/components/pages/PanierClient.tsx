"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api-client";
import { prix } from "@/lib/format";
import type { Commande } from "@/lib/types";
import { usePanier } from "@/components/CartProvider";
import { Chargement, Erreur, Vide, ui } from "@/components/ui";

export default function PanierClient() {
  const router = useRouter();
  const panier = usePanier();
  const [mode, setMode] = useState("SUR_PLACE");
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);

  async function commander() {
    setOccupe(true);
    setErreur("");
    try {
      const items = panier.lignes.map((l) =>
        l.type === "menu"
          ? { crepeId: l.crepeId, quantite: l.quantite }
          : { ingredients: (l.ingredients ?? []).map((i) => ({ ingredientId: i.ingredientId })), quantite: l.quantite }
      );
      const commande = await api<Commande>("/api/orders", { method: "POST", body: JSON.stringify({ mode, items }) });
      panier.vider();
      router.push(`/commandes/${commande.id}`);
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  }

  if (!panier.charge) return <Chargement />;

  if (panier.lignes.length === 0) {
    return (
      <div className="space-y-4">
        <Vide>Ton panier est vide.</Vide>
        <div className="flex justify-center gap-3">
          <Link href="/menu" className={ui.bouton}>Voir le menu</Link>
          <Link href="/composer" className={ui.boutonLeger}>Composer une crêpe</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section className={`${ui.carte} space-y-4`}>
        {panier.lignes.map((l) => (
          <div key={l.cle} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0E8F8] pb-4 last:border-0 last:pb-0">
            <div className="min-w-0">
              <p className="font-bold text-[#3B2A55]">{l.nom}</p>
              {l.ingredients && <p className="text-sm text-[#5A4490]">{l.ingredients.map((i) => i.nom).join(" · ")}</p>}
              <p className="text-sm text-[#D93F7E]">{prix(l.prixUnitaire)} l&apos;unité</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => panier.changerQuantite(l.cle, l.quantite - 1)} className="h-8 w-8 rounded-full bg-[#F3EEFF] font-bold text-[#5A4490]" aria-label="Moins">−</button>
              <span className="w-6 text-center font-semibold">{l.quantite}</span>
              <button onClick={() => panier.changerQuantite(l.cle, l.quantite + 1)} className="h-8 w-8 rounded-full bg-[#F3EEFF] font-bold text-[#5A4490]" aria-label="Plus">+</button>
              <button onClick={() => panier.retirer(l.cle)} className="ml-2 text-sm font-semibold text-[#B0245C] underline">Retirer</button>
            </div>
          </div>
        ))}
      </section>

      <aside className={`${ui.carte} h-fit space-y-4`}>
        <h2 className="text-xl font-bold text-[#3B2A55]">Ma commande</h2>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-semibold text-[#5A4490]">Où la manger ?</legend>
          {[["SUR_PLACE", "Sur place"], ["A_EMPORTER", "À emporter"]].map(([v, label]) => (
            <label key={v} className="flex cursor-pointer items-center gap-2 text-[#3B2A55]">
              <input type="radio" name="mode" value={v} checked={mode === v} onChange={() => setMode(v)} className="accent-[#D93F7E]" />
              {label}
            </label>
          ))}
        </fieldset>
        <div className="flex justify-between border-t border-[#E6DCF2] pt-3 text-lg font-bold text-[#3B2A55]">
          <span>Total</span><span className="text-[#D93F7E]">{prix(panier.total)}</span>
        </div>
        <Erreur message={erreur} />
        <button onClick={commander} disabled={occupe} className={`${ui.bouton} w-full`}>
          {occupe ? "Envoi…" : "Commander"}
        </button>
        <p className="text-xs text-[#5A4490]">Le prix et la disponibilité sont vérifiés par le serveur au moment de la commande.</p>
      </aside>
    </div>
  );
}