"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { prix } from "@/lib/format";
import type { Crepe } from "@/lib/types";
import { usePanier } from "@/components/CartProvider";
import { Badge, Chargement, Erreur, Succes, Vide, ui } from "@/components/ui";

export default function MenuClient() {
  const panier = usePanier();
  const [crepes, setCrepes] = useState<Crepe[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<Crepe[]>("/api/crepes").then(setCrepes).catch((e) => setErreur(e.message));
  }, []);

  function ajouter(c: Crepe) {
    panier.ajouter({ type: "menu", crepeId: c.id, nom: c.nom, prixUnitaire: c.prix });
    setMessage(`« ${c.nom} » ajoutée au panier`);
    setTimeout(() => setMessage(""), 2500);
  }

  if (!crepes && !erreur) return <Chargement />;
  return (
    <div className="space-y-4">
      <Erreur message={erreur} />
      <Succes message={message} />
      {crepes && crepes.length === 0 && <Vide>Le menu est vide pour le moment.</Vide>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {crepes?.map((c) => {
          const bloquee = !c.compatible || c.epuisee;
          return (
            <article key={c.id} className={`${ui.carte} flex flex-col gap-3 ${bloquee ? "opacity-70" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-xl font-bold text-[#3B2A55]">{c.nom}</h2>
                <span className="whitespace-nowrap text-lg font-bold text-[#D93F7E]">{prix(c.prix)}</span>
              </div>
              {c.description && <p className="text-sm text-[#5A4490]">{c.description}</p>}
              <p className="text-sm text-[#3B2A55]">{c.ingredients.map((i) => i.nom).join(" · ")}</p>
              <div className="flex flex-wrap gap-1">
                {c.allergenes.map((a) => (
                  <Badge key={a} className={c.conflits.includes(a) ? "bg-[#FDE7EF] text-[#B0245C]" : "bg-[#F3EEFF] text-[#5A4490]"}>
                    {a}
                  </Badge>
                ))}
              </div>
              <div className="mt-auto space-y-2">
                {!c.compatible && <p className="text-sm font-semibold text-[#B0245C]">Contient {c.conflits.join(", ")} (ton allergie)</p>}
                {c.compatible && c.epuisee && <p className="text-sm font-semibold text-[#8A6100]">Momentanément épuisée</p>}
                <button onClick={() => ajouter(c)} disabled={bloquee} className={`${ui.bouton} w-full`}>
                  Ajouter au panier
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}