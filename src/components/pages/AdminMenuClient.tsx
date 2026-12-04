"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { prix } from "@/lib/format";
import type { Crepe, IngredientAdmin } from "@/lib/types";
import { Badge, Chargement, Erreur, Succes, ui } from "@/components/ui";

type Formulaire = { id: number | null; nom: string; description: string; prix: string; disponible: boolean; lignes: Record<number, string> };
const VIDE: Formulaire = { id: null, nom: "", description: "", prix: "", disponible: true, lignes: {} };

export default function AdminMenuClient() {
  const [crepes, setCrepes] = useState<Crepe[] | null>(null);
  const [ingredients, setIngredients] = useState<IngredientAdmin[]>([]);
  const [form, setForm] = useState<Formulaire>(VIDE);
  const [ouvert, setOuvert] = useState(false);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const charger = useCallback(async () => {
    try {
      const [c, i] = await Promise.all([api<Crepe[]>("/api/crepes"), api<IngredientAdmin[]>("/api/ingredients")]);
      setCrepes(c);
      setIngredients(i);
    } catch (e) { setErreur((e as Error).message); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const info = (m: string) => { setMessage(m); setTimeout(() => setMessage(""), 3000); };

  function modifier(c: Crepe) {
    setForm({ id: c.id, nom: c.nom, description: c.description, prix: String(c.prix), disponible: c.disponible,
      lignes: Object.fromEntries(c.ingredients.map((i) => [i.id, String(i.quantite)])) });
    setOuvert(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    const lignes = Object.entries(form.lignes).map(([id, q]) => ({ ingredientId: Number(id), quantite: Number(q) || 1 }));
    const corps = { nom: form.nom, description: form.description, prix: Number(form.prix), disponible: form.disponible, ingredients: lignes };
    try {
      if (form.id) await api(`/api/crepes/${form.id}`, { method: "PATCH", body: JSON.stringify(corps) });
      else await api("/api/crepes", { method: "POST", body: JSON.stringify(corps) });
      info(form.id ? "Crêpe modifiée" : "Crêpe ajoutée au menu");
      setForm(VIDE);
      setOuvert(false);
      await charger();
    } catch (err) { setErreur((err as Error).message); }
  }

  async function basculer(c: Crepe) {
    try {
      await api(`/api/crepes/${c.id}`, { method: "PATCH", body: JSON.stringify({ disponible: !c.disponible }) });
      await charger();
    } catch (e) { setErreur((e as Error).message); }
  }

  async function supprimer(c: Crepe) {
    if (!window.confirm(`Supprimer « ${c.nom} » du menu ? Les anciennes commandes sont conservées.`)) return;
    try {
      await api(`/api/crepes/${c.id}`, { method: "DELETE" });
      info("Crêpe supprimée");
      await charger();
    } catch (e) { setErreur((e as Error).message); }
  }

  if (!crepes && !erreur) return <Chargement />;
  return (
    <div className="space-y-5">
      <Erreur message={erreur} />
      <Succes message={message} />
      <button onClick={() => { setForm(VIDE); setOuvert(!ouvert); }} className={ui.boutonLeger}>{ouvert ? "Fermer" : "Ajouter une crêpe"}</button>

      {ouvert && (
        <form onSubmit={enregistrer} className={`${ui.carte} space-y-4`}>
          <h2 className="text-xl font-bold text-[#3B2A55]">{form.id ? "Modifier la crêpe" : "Nouvelle crêpe"}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className={ui.etiquette}>Nom<input required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} className={ui.champ} /></label>
            <label className={ui.etiquette}>Prix<input required type="number" step="0.01" min="0" value={form.prix} onChange={(e) => setForm({ ...form, prix: e.target.value })} className={ui.champ} /></label>
            <label className="flex items-end gap-2 pb-2 text-sm font-semibold text-[#5A4490]">
              <input type="checkbox" checked={form.disponible} onChange={(e) => setForm({ ...form, disponible: e.target.checked })} className="accent-[#D93F7E]" /> Au menu
            </label>
            <label className={`${ui.etiquette} sm:col-span-3`}>Description<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={300} className={ui.champ} /></label>
          </div>
          <div>
            <p className={ui.etiquette}>Ingrédients (coche, puis indique la quantité)</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ingredients.map((i) => {
                const actif = form.lignes[i.id] !== undefined;
                return (
                  <div key={i.id} className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 ${actif ? "border-[#D93F7E] bg-[#FDF0F6]" : "border-[#E6DCF2] bg-white"}`}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#3B2A55]">
                      <input type="checkbox" checked={actif} className="accent-[#D93F7E]"
                        onChange={() => {
                          const l = { ...form.lignes };
                          if (actif) delete l[i.id]; else l[i.id] = "1";
                          setForm({ ...form, lignes: l });
                        }} />
                      {i.nom}
                    </label>
                    {actif && <input type="number" min="0.01" step="0.01" value={form.lignes[i.id]} aria-label={`Quantité de ${i.nom}`}
                      onChange={(e) => setForm({ ...form, lignes: { ...form.lignes, [i.id]: e.target.value } })} className="w-16 rounded-lg border border-[#E6DCF2] px-2 py-1 text-sm" />}
                  </div>
                );
              })}
            </div>
          </div>
          <button className={ui.bouton}>{form.id ? "Enregistrer les modifications" : "Ajouter au menu"}</button>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {crepes?.map((c) => (
          <article key={c.id} className={`${ui.carte} space-y-2 ${c.disponible ? "" : "opacity-70"}`}>
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-bold text-[#3B2A55]">{c.nom}</h2>
              <span className="font-bold text-[#D93F7E]">{prix(c.prix)}</span>
            </div>
            {c.description && <p className="text-sm text-[#5A4490]">{c.description}</p>}
            <p className="text-sm text-[#3B2A55]">{c.ingredients.map((i) => (i.quantite !== 1 ? `${i.quantite} × ${i.nom}` : i.nom)).join(" · ")}</p>
            <div className="flex flex-wrap gap-1">
              {!c.disponible && <Badge className="bg-[#F0E8F8] text-[#5A4490]">Retirée du menu</Badge>}
              {c.epuisee && <Badge className="bg-[#FFF1C9] text-[#8A6100]">Ingrédient épuisé</Badge>}
              {c.allergenes.map((a) => <Badge key={a}>{a}</Badge>)}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button onClick={() => modifier(c)} className={ui.boutonLeger}>Modifier</button>
              <button onClick={() => basculer(c)} className={ui.boutonLeger}>{c.disponible ? "Retirer du menu" : "Remettre au menu"}</button>
              <button onClick={() => supprimer(c)} className="rounded-full border-2 border-[#B0245C] px-5 py-2 font-semibold text-[#B0245C] hover:bg-[#B0245C] hover:text-white">Supprimer</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}