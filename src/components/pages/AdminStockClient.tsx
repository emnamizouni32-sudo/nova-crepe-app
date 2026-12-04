"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { dateHeure, prix } from "@/lib/format";
import type { Allergene, IngredientAdmin, Mouvement, PrevisionIngredient } from "@/lib/types";
import { Badge, Chargement, Erreur, Succes, ui } from "@/components/ui";

const VIDE = { nom: "", categorie: "garniture", type: "SUCRE", prix: "", quantiteStock: "", seuilAlerte: "", tags: "", legerete: "3", allergenes: [] as number[] };

export default function AdminStockClient() {
  const [ingredients, setIngredients] = useState<IngredientAdmin[] | null>(null);
  const [allergenes, setAllergenes] = useState<Allergene[]>([]);
  const [previsions, setPrevisions] = useState<Map<number, PrevisionIngredient>>(new Map());
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [quantites, setQuantites] = useState<Record<number, string>>({});
  const [ouvert, setOuvert] = useState<number | null>(null);
  const [historique, setHistorique] = useState<Mouvement[]>([]);
  const [form, setForm] = useState(VIDE);
  const [afficherForm, setAfficherForm] = useState(false);

  const charger = useCallback(async () => {
    try {
      setIngredients(await api<IngredientAdmin[]>("/api/ingredients"));
      const ml = await api<{ prevision: { ingredients: PrevisionIngredient[] } }>("/api/ml");
      setPrevisions(new Map(ml.prevision.ingredients.map((p) => [p.id, p])));
    } catch (e) {
      setErreur((e as Error).message);
    }
  }, []);

  useEffect(() => {
    charger();
    api<Allergene[]>("/api/allergens").then(setAllergenes).catch(() => {});
  }, [charger]);

  const info = (m: string) => { setMessage(m); setTimeout(() => setMessage(""), 3000); };

  async function reapprovisionner(i: IngredientAdmin) {
    setErreur("");
    try {
      await api(`/api/ingredients/${i.id}/restock`, { method: "POST", body: JSON.stringify({ quantite: Number(quantites[i.id]), raison: "Réapprovisionnement" }) });
      setQuantites({ ...quantites, [i.id]: "" });
      info(`Stock de « ${i.nom} » mis à jour`);
      await charger();
      if (ouvert === i.id) await voirHistorique(i.id, true);
    } catch (e) { setErreur((e as Error).message); }
  }

  async function basculerDispo(i: IngredientAdmin) {
    setErreur("");
    try {
      await api(`/api/ingredients/${i.id}`, { method: "PATCH", body: JSON.stringify({ disponible: !i.disponible }) });
      await charger();
    } catch (e) { setErreur((e as Error).message); }
  }

  async function voirHistorique(id: number, forcer = false) {
    if (ouvert === id && !forcer) { setOuvert(null); return; }
    try {
      setHistorique(await api<Mouvement[]>(`/api/ingredients/${id}/movements`));
      setOuvert(id);
    } catch (e) { setErreur((e as Error).message); }
  }

  async function ajouter(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    try {
      await api("/api/ingredients", {
        method: "POST",
        body: JSON.stringify({
          nom: form.nom, categorie: form.categorie, type: form.type, prix: Number(form.prix),
          quantiteStock: Number(form.quantiteStock || 0), seuilAlerte: Number(form.seuilAlerte || 0),
          legerete: Number(form.legerete), allergenes: form.allergenes,
          tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        }),
      });
      setForm(VIDE);
      setAfficherForm(false);
      info("Ingrédient ajouté");
      await charger();
    } catch (err) { setErreur((err as Error).message); }
  }

  if (!ingredients && !erreur) return <Chargement />;
  const enAlerte = (ingredients ?? []).filter((i) => i.enAlerte);

  return (
    <div className="space-y-5">
      <Erreur message={erreur} />
      <Succes message={message} />

      {enAlerte.length > 0 && (
        <div className="rounded-2xl bg-[#FDE7EF] p-4 text-[#B0245C]">
          <p className="font-bold">Stock faible : {enAlerte.length} ingrédient{enAlerte.length > 1 ? "s" : ""}</p>
          <p className="text-sm">{enAlerte.map((i) => `${i.nom} (${i.quantiteStock}/${i.seuilAlerte})`).join(" · ")}</p>
        </div>
      )}

      <div>
        <button onClick={() => setAfficherForm(!afficherForm)} className={ui.boutonLeger}>{afficherForm ? "Fermer" : "Ajouter un ingrédient"}</button>
      </div>

      {afficherForm && (
        <form onSubmit={ajouter} className={`${ui.carte} grid gap-4 sm:grid-cols-3`}>
          <label className={ui.etiquette}>Nom<input required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} className={ui.champ} /></label>
          <label className={ui.etiquette}>Catégorie
            <select value={form.categorie} onChange={(e) => setForm({ ...form, categorie: e.target.value })} className={ui.champ}>
              {["base", "garniture", "fruit", "légume", "supplément"].map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className={ui.etiquette}>Goût
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={ui.champ}>
              <option value="SUCRE">Sucré</option><option value="SALE">Salé</option><option value="NEUTRE">Neutre</option>
            </select>
          </label>
          <label className={ui.etiquette}>Prix<input required type="number" step="0.01" min="0" value={form.prix} onChange={(e) => setForm({ ...form, prix: e.target.value })} className={ui.champ} /></label>
          <label className={ui.etiquette}>Stock de départ<input type="number" step="0.01" min="0" value={form.quantiteStock} onChange={(e) => setForm({ ...form, quantiteStock: e.target.value })} className={ui.champ} /></label>
          <label className={ui.etiquette}>Seuil d&apos;alerte<input type="number" step="0.01" min="0" value={form.seuilAlerte} onChange={(e) => setForm({ ...form, seuilAlerte: e.target.value })} className={ui.champ} /></label>
          <label className={ui.etiquette}>Légèreté (1 à 5)<input type="number" min="1" max="5" value={form.legerete} onChange={(e) => setForm({ ...form, legerete: e.target.value })} className={ui.champ} /></label>
          <label className={`${ui.etiquette} sm:col-span-2`}>Mots-clés (virgules)<input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="chocolat, fruits" className={ui.champ} /></label>
          <div className="sm:col-span-3">
            <p className={ui.etiquette}>Allergènes contenus</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {allergenes.map((a) => {
                const actif = form.allergenes.includes(a.id);
                return (
                  <button key={a.id} type="button" onClick={() => setForm({ ...form, allergenes: actif ? form.allergenes.filter((x) => x !== a.id) : [...form.allergenes, a.id] })}
                    className={`rounded-full border-2 px-3 py-1 text-sm font-semibold ${actif ? "border-[#B0245C] bg-[#FDE7EF] text-[#B0245C]" : "border-[#E6DCF2] bg-white text-[#3B2A55]"}`}>
                    {a.nom}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="sm:col-span-3"><button className={ui.bouton}>Enregistrer l&apos;ingrédient</button></div>
        </form>
      )}

      <div className={`${ui.carte} overflow-x-auto p-0`}>
        <table className="w-full min-w-[820px] text-left text-sm text-[#3B2A55]">
          <thead className="bg-[#F3EEFF] text-[#5A4490]">
            <tr>
              <th className="px-4 py-3">Ingrédient</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Prévision (IA)</th>
              <th className="px-4 py-3">Disponible</th><th className="px-4 py-3">Réapprovisionner</th><th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {ingredients?.map((i) => {
              const p = previsions.get(i.id);
              return (
                <Fragment key={i.id}>
                  <tr className="border-t border-[#F0E8F8]">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{i.nom}</p>
                      <p className="text-xs text-[#5A4490]">{i.categorie} · {prix(i.prix)}{i.allergenes.length > 0 && ` · ${i.allergenes.map((a) => a.nom).join(", ")}`}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${i.enAlerte ? "text-[#B0245C]" : ""}`}>{i.quantiteStock}</span>
                      <span className="text-xs text-[#5A4490]"> / seuil {i.seuilAlerte}</span>
                      {i.enAlerte && <div><Badge className="bg-[#FDE7EF] text-[#B0245C]">Stock faible</Badge></div>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {p ? (
                        <>
                          <p>{p.joursRestants === null ? "Pas de consommation" : `Rupture dans ~${p.joursRestants} j`}</p>
                          <p className="text-[#5A4490]">{p.quantiteConseillee > 0 ? `Conseil : commander ${p.quantiteConseillee}` : "Stock suffisant (14 j)"}</p>
                        </>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => basculerDispo(i)} className={`rounded-full px-3 py-1 text-xs font-semibold ${i.disponible ? "bg-[#D9F5E3] text-[#1F7A45]" : "bg-[#F0E8F8] text-[#5A4490]"}`}>
                        {i.disponible ? "Oui" : "Non"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <input type="number" min="0" step="0.01" value={quantites[i.id] ?? ""} onChange={(e) => setQuantites({ ...quantites, [i.id]: e.target.value })} placeholder="Qté" className="w-20 rounded-lg border border-[#E6DCF2] px-2 py-1" aria-label={`Quantité à ajouter pour ${i.nom}`} />
                        <button onClick={() => reapprovisionner(i)} disabled={!(Number(quantites[i.id]) > 0)} className="rounded-full bg-[#7B5EC9] px-3 py-1 text-xs font-semibold text-white disabled:opacity-40">Ajouter</button>
                      </div>
                    </td>
                    <td className="px-4 py-3"><button onClick={() => voirHistorique(i.id)} className="text-xs font-semibold text-[#7B5EC9] underline">{ouvert === i.id ? "Masquer" : "Historique"}</button></td>
                  </tr>
                  {ouvert === i.id && (
                    <tr className="bg-[#FBF8FE]">
                      <td colSpan={6} className="px-4 py-3">
                        <ul className="grid gap-1 text-xs text-[#3B2A55] sm:grid-cols-2">
                          {historique.slice(0, 10).map((m) => (
                            <li key={m.id}><span className={m.quantite < 0 ? "text-[#B0245C]" : "text-[#1F7A45]"}>{m.quantite > 0 ? "+" : ""}{m.quantite}</span> · {m.raison} · {dateHeure(m.date)}</li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}