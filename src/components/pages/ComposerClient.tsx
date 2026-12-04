"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api-client";
import { prix } from "@/lib/format";
import type { IngredientClient, Preferences, Proposition } from "@/lib/types";
import { usePanier } from "@/components/CartProvider";
import { Badge, Chargement, Erreur, Succes, ui } from "@/components/ui";

type Reponse = { propositions: Proposition[]; compris?: string[]; methode?: string; intention?: { type: { classe: string; confiance: number }; legerete: { classe: string; confiance: number } } };

const GARNITURES = ["garniture", "fruit", "légume"];

export default function ComposerClient() {
  const panier = usePanier();
  const [ingredients, setIngredients] = useState<IngredientClient[] | null>(null);
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const [baseId, setBaseId] = useState<number | null>(null);
  const [choisis, setChoisis] = useState<number[]>([]);
  const [quantite, setQuantite] = useState(1);

  // Recommandations
  const [type, setType] = useState("");
  const [legerete, setLegerete] = useState(3);
  const [tags, setTags] = useState<string[]>([]);
  const [phrase, setPhrase] = useState("");
  const [reco, setReco] = useState<Reponse | null>(null);
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    Promise.all([api<IngredientClient[]>("/api/ingredients"), api<Preferences>("/api/profile/preferences")])
      .then(([ings, p]) => {
        setIngredients(ings);
        setPrefs(p);
        setType(p.typePrefere === "SUCRE" || p.typePrefere === "SALE" ? p.typePrefere : "");
        setLegerete(p.niveauLegerete);
        setTags(p.tagsFavoris);
      })
      .catch((e) => setErreur(e.message));
  }, []);

  const conflits = (i: IngredientClient) => i.allergenes.filter((a) => prefs?.allergenes.includes(a.id)).map((a) => a.nom);
  const tagsConnus = useMemo(() => [...new Set((ingredients ?? []).flatMap((i) => i.tags))].filter((t) => t !== "base").sort(), [ingredients]);
  const parId = useMemo(() => new Map((ingredients ?? []).map((i) => [i.id, i])), [ingredients]);

  const selection = [baseId, ...choisis].filter((x): x is number => x !== null).map((id) => parId.get(id)!).filter(Boolean);
  const total = Math.round(selection.reduce((s, i) => s + i.prix, 0) * 100) / 100;
  const pret = baseId !== null && choisis.length > 0;

  function basculer(id: number) {
    setChoisis((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  }

  function ajouterAuPanier() {
    panier.ajouter({
      type: "perso",
      nom: "Crêpe personnalisée",
      prixUnitaire: total,
      quantite,
      ingredients: selection.map((i) => ({ ingredientId: i.id, nom: i.nom })),
    });
    setMessage("Crêpe ajoutée au panier");
    setTimeout(() => setMessage(""), 2500);
  }

  function appliquer(p: Proposition) {
    const base = p.ingredients.find((i) => parId.get(i.id)?.categorie === "base");
    setBaseId(base?.id ?? null);
    setChoisis(p.ingredients.filter((i) => i.id !== base?.id).map((i) => i.id));
    document.getElementById("composition")?.scrollIntoView({ behavior: "smooth" });
  }

  async function recommander() {
    setOccupe(true);
    setErreur("");
    try {
      const q = new URLSearchParams({ legerete: String(legerete), tags: tags.join(",") });
      q.set("type", type || "AUCUN");
      setReco(await api<Reponse>(`/api/recommendations?${q}`));
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  }

  async function recommanderPhrase() {
    setOccupe(true);
    setErreur("");
    try {
      setReco(await api<Reponse>("/api/recommendations/phrase", { method: "POST", body: JSON.stringify({ texte: phrase }) }));
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  }

  if (!ingredients && !erreur) return <Chargement />;
  const groupe = (f: (i: IngredientClient) => boolean) => (ingredients ?? []).filter(f);
  const bases = groupe((i) => i.categorie === "base");
  const garnitures = groupe((i) => GARNITURES.includes(i.categorie) || (i.categorie !== "base" && i.categorie !== "supplément"));
  const supplements = groupe((i) => i.categorie === "supplément");

  const pastille = (i: IngredientClient, actif: boolean, onClick: () => void) => {
    const c = conflits(i);
    return (
      <button
        key={i.id}
        type="button"
        onClick={onClick}
        disabled={c.length > 0}
        title={c.length > 0 ? `Contient ${c.join(", ")} (ton allergie)` : undefined}
        className={`rounded-full border-2 px-4 py-1.5 text-sm font-semibold transition ${
          c.length > 0
            ? "cursor-not-allowed border-[#E6DCF2] bg-[#F5F0FA] text-[#B0A3C4] line-through"
            : actif
              ? "border-[#D93F7E] bg-[#D93F7E] text-white"
              : "border-[#E6DCF2] bg-white text-[#3B2A55] hover:border-[#C9A8F0]"
        }`}
      >
        {i.nom} · {prix(i.prix)}
      </button>
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Erreur message={erreur} />

        <section className={`${ui.carte} space-y-4`}>
          <h2 className="text-xl font-bold text-[#3B2A55]">Dis-moi ce dont tu as envie</h2>
          <p className="text-sm text-[#5A4490]">Écris une phrase : l&apos;application comprend ta demande et te propose des crêpes.</p>
          <textarea
            value={phrase}
            onChange={(e) => setPhrase(e.target.value)}
            rows={2}
            maxLength={300}
            placeholder="Ex : quelque chose de sucré, pas trop lourd, avec du chocolat et des fruits"
            className={ui.champ}
          />
          <button onClick={recommanderPhrase} disabled={occupe || phrase.trim().length < 3} className={ui.bouton}>
            Me proposer des crêpes
          </button>

          <details className="rounded-2xl bg-[#F3EEFF] p-4">
            <summary className="cursor-pointer font-semibold text-[#5A4490]">Ou choisis tes critères</summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className={ui.etiquette}>
                Goût
                <select value={type} onChange={(e) => setType(e.target.value)} className={ui.champ}>
                  <option value="">Peu importe</option>
                  <option value="SUCRE">Sucré</option>
                  <option value="SALE">Salé</option>
                </select>
              </label>
              <label className={ui.etiquette}>
                Légèreté : {legerete} ({legerete >= 4 ? "léger" : legerete <= 2 ? "copieux" : "équilibré"})
                <input type="range" min={1} max={5} value={legerete} onChange={(e) => setLegerete(Number(e.target.value))} className="accent-[#D93F7E]" />
              </label>
              <div className="sm:col-span-2">
                <p className={ui.etiquette}>J&apos;aime</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {tagsConnus.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTags((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]))}
                      className={`rounded-full px-3 py-1 text-sm font-semibold ${tags.includes(t) ? "bg-[#7B5EC9] text-white" : "bg-white text-[#5A4490]"}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={recommander} disabled={occupe} className={`${ui.boutonLeger} sm:col-span-2`}>
                Voir les recommandations
              </button>
            </div>
          </details>
        </section>

        {reco && (
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#3B2A55]">Nos propositions pour toi</h2>
            {reco.compris && reco.compris.length > 0 && (
              <p className="text-sm text-[#5A4490]">
                J&apos;ai compris : <strong>{reco.compris.join(" · ")}</strong>
                {reco.intention && <span> (confiance du modèle : goût {reco.intention.type.confiance} %, légèreté {reco.intention.legerete.confiance} %)</span>}
              </p>
            )}
            {reco.propositions.length === 0 && <p className="rounded-2xl bg-[#F3EEFF] p-4 text-[#5A4490]">Aucune composition ne correspond (allergies ou stock). Essaie d&apos;autres critères.</p>}
            <div className="grid gap-4 sm:grid-cols-3">
              {reco.propositions.map((p) => (
                <article key={p.ingredients.map((i) => i.id).join("-")} className={`${ui.carte} flex flex-col gap-2`}>
                  <div className="flex items-start justify-between">
                    <h3 className="font-bold capitalize text-[#3B2A55]">{p.nom}</h3>
                    <Badge className="bg-[#D93F7E] text-white">{p.score}/100</Badge>
                  </div>
                  <p className="text-sm text-[#3B2A55]">{p.ingredients.map((i) => i.nom).join(" · ")}</p>
                  <div className="flex flex-wrap gap-1">{p.raisons.map((r) => <Badge key={r}>{r}</Badge>)}</div>
                  <p className="mt-auto font-bold text-[#D93F7E]">{prix(p.prix)}</p>
                  <button onClick={() => appliquer(p)} className={ui.boutonLeger}>Choisir</button>
                </article>
              ))}
            </div>
          </section>
        )}

        <section id="composition" className={`${ui.carte} space-y-5`}>
          <h2 className="text-xl font-bold text-[#3B2A55]">Compose ta crêpe</h2>
          <div>
            <h3 className="mb-2 font-semibold text-[#5A4490]">1. Choisis ta base</h3>
            <div className="flex flex-wrap gap-2">{bases.map((i) => pastille(i, baseId === i.id, () => setBaseId(i.id)))}</div>
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-[#5A4490]">2. Ajoute tes garnitures</h3>
            <div className="flex flex-wrap gap-2">{garnitures.map((i) => pastille(i, choisis.includes(i.id), () => basculer(i.id)))}</div>
          </div>
          {supplements.length > 0 && (
            <div>
              <h3 className="mb-2 font-semibold text-[#5A4490]">3. Un supplément ?</h3>
              <div className="flex flex-wrap gap-2">{supplements.map((i) => pastille(i, choisis.includes(i.id), () => basculer(i.id)))}</div>
            </div>
          )}
        </section>
      </div>

      <aside className={`${ui.carte} h-fit space-y-4 lg:sticky lg:top-24`}>
        <h2 className="text-xl font-bold text-[#3B2A55]">Ta crêpe</h2>
        {selection.length === 0 ? (
          <p className="text-sm text-[#5A4490]">Choisis une base puis au moins une garniture.</p>
        ) : (
          <ul className="space-y-1 text-[#3B2A55]">
            {selection.map((i) => (
              <li key={i.id} className="flex justify-between"><span>{i.nom}</span><span>{prix(i.prix)}</span></li>
            ))}
          </ul>
        )}
        <div className="flex justify-between border-t border-[#E6DCF2] pt-3 text-lg font-bold text-[#3B2A55]">
          <span>Prix</span><span className="text-[#D93F7E]">{prix(total)}</span>
        </div>
        <label className={ui.etiquette}>
          Quantité
          <input type="number" min={1} max={10} value={quantite} onChange={(e) => setQuantite(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} className={ui.champ} />
        </label>
        <button onClick={ajouterAuPanier} disabled={!pret} className={`${ui.bouton} w-full`}>
          Ajouter au panier
        </button>
        {!pret && selection.length > 0 && <p className="text-xs text-[#5A4490]">Il faut une base et au moins une garniture.</p>}
        <Succes message={message} />
      </aside>
    </div>
  );
}