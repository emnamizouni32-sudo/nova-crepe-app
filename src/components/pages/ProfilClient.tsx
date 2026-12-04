"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { Allergene, Preferences } from "@/lib/types";
import { Chargement, Erreur, Succes, ui } from "@/components/ui";

export default function ProfilClient() {
  const [allergenes, setAllergenes] = useState<Allergene[] | null>(null);
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [tagsTexte, setTagsTexte] = useState("");
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    Promise.all([api<Allergene[]>("/api/allergens"), api<Preferences>("/api/profile/preferences")])
      .then(([a, p]) => { setAllergenes(a); setPrefs(p); setTagsTexte(p.tagsFavoris.join(", ")); })
      .catch((e) => setErreur(e.message));
  }, []);

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (!prefs) return;
    setOccupe(true);
    setErreur("");
    setMessage("");
    try {
      const sauve = await api<Preferences>("/api/profile/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          typePrefere: prefs.typePrefere,
          niveauLegerete: prefs.niveauLegerete,
          allergenes: prefs.allergenes,
          tagsFavoris: tagsTexte.split(",").map((t) => t.trim()).filter(Boolean),
        }),
      });
      setPrefs(sauve);
      setTagsTexte(sauve.tagsFavoris.join(", "));
      setMessage("Profil enregistré");
    } catch (err) {
      setErreur((err as Error).message);
    } finally {
      setOccupe(false);
    }
  }

  if (!prefs && !erreur) return <Chargement />;
  if (!prefs || !allergenes) return <Erreur message={erreur} />;

  return (
    <form onSubmit={enregistrer} className={`${ui.carte} mx-auto max-w-2xl space-y-6`}>
      <fieldset>
        <legend className="mb-2 text-lg font-bold text-[#3B2A55]">Mes allergies et intolérances</legend>
        <p className="mb-3 text-sm text-[#5A4490]">Les ingrédients concernés seront bloqués dans le composeur, les recommandations et les commandes.</p>
        <div className="flex flex-wrap gap-2">
          {allergenes.map((a) => {
            const actif = prefs.allergenes.includes(a.id);
            return (
              <label key={a.id} className={`cursor-pointer rounded-full border-2 px-4 py-1.5 text-sm font-semibold ${actif ? "border-[#B0245C] bg-[#FDE7EF] text-[#B0245C]" : "border-[#E6DCF2] bg-white text-[#3B2A55]"}`}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={actif}
                  onChange={() => setPrefs({ ...prefs, allergenes: actif ? prefs.allergenes.filter((x) => x !== a.id) : [...prefs.allergenes, a.id] })}
                />
                {a.nom}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={ui.etiquette}>
          Ce que je préfère
          <select value={prefs.typePrefere} onChange={(e) => setPrefs({ ...prefs, typePrefere: e.target.value })} className={ui.champ}>
            <option value="NEUTRE">Pas de préférence</option>
            <option value="SUCRE">Sucré</option>
            <option value="SALE">Salé</option>
          </select>
        </label>
        <label className={ui.etiquette}>
          Légèreté : {prefs.niveauLegerete} sur 5
          <input type="range" min={1} max={5} value={prefs.niveauLegerete}
            onChange={(e) => setPrefs({ ...prefs, niveauLegerete: Number(e.target.value) })} className="accent-[#D93F7E]" />
          <span className="text-xs font-normal text-[#5A4490]">1 = copieux, 5 = très léger</span>
        </label>
      </div>

      <label className={ui.etiquette}>
        Mes goûts (séparés par des virgules)
        <input value={tagsTexte} onChange={(e) => setTagsTexte(e.target.value)} placeholder="chocolat, fruits, fromage" className={ui.champ} />
      </label>

      <Erreur message={erreur} />
      <Succes message={message} />
      <button disabled={occupe} className={ui.bouton}>{occupe ? "Enregistrement…" : "Enregistrer mon profil"}</button>
    </form>
  );
}