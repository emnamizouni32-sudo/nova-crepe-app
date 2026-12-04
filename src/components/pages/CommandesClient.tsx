"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { BADGE_STATUT, dateHeure, prix } from "@/lib/format";
import { LIBELLE_MODE, LIBELLE_STATUT, type Statut } from "@/lib/commande";
import type { Commande } from "@/lib/types";
import { usePanier } from "@/components/CartProvider";
import { Badge, Chargement, Erreur, Vide, ui } from "@/components/ui";

export default function CommandesClient() {
  const router = useRouter();
  const panier = usePanier();
  const [commandes, setCommandes] = useState<Commande[] | null>(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    api<Commande[]>("/api/orders").then(setCommandes).catch((e) => setErreur(e.message));
  }, []);

  // « Recommander » : on remet les lignes de la commande dans le panier (le serveur revérifie tout)
  function recommander(c: Commande) {
    for (const l of c.items) {
      if (l.crepeId) panier.ajouter({ type: "menu", crepeId: l.crepeId, nom: l.nom, prixUnitaire: l.prixUnitaire, quantite: l.quantite });
      else if (l.personnalisee) {
        panier.ajouter({ type: "perso", nom: l.nom, prixUnitaire: l.prixUnitaire, quantite: l.quantite,
          ingredients: l.ingredients.map((i) => ({ ingredientId: i.ingredientId, nom: i.nom })) });
      }
    }
    router.push("/panier");
  }

  if (!commandes && !erreur) return <Chargement />;
  return (
    <div className="space-y-4">
      <Erreur message={erreur} />
      {commandes && commandes.length === 0 && (
        <div className="space-y-4">
          <Vide>Tu n&apos;as pas encore passé de commande.</Vide>
          <div className="flex justify-center"><Link href="/menu" className={ui.bouton}>Voir le menu</Link></div>
        </div>
      )}
      {commandes?.map((c) => (
        <article key={c.id} className={`${ui.carte} flex flex-wrap items-center justify-between gap-4`}>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link href={`/commandes/${c.id}`} className="text-lg font-bold text-[#3B2A55] underline">Commande n°{c.id}</Link>
              <Badge className={BADGE_STATUT[c.statut]}>{LIBELLE_STATUT[c.statut as Statut]}</Badge>
            </div>
            <p className="text-sm text-[#5A4490]">{dateHeure(c.dateCreation)} · {LIBELLE_MODE[c.mode]}</p>
            <p className="text-sm text-[#3B2A55]">{c.items.map((i) => `${i.quantite} × ${i.nom}`).join(", ")}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold text-[#D93F7E]">{prix(c.total)}</span>
            <button onClick={() => recommander(c)} className={ui.boutonLeger}>Recommander</button>
          </div>
        </article>
      ))}
    </div>
  );
}