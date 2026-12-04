"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type LignePanier = {
  cle: string;
  type: "menu" | "perso";
  crepeId?: number;
  nom: string;
  prixUnitaire: number;
  quantite: number;
  ingredients?: { ingredientId: number; nom: string }[];
};

type Contexte = {
  charge: boolean; // le panier enregistré dans le navigateur est-il chargé ?
  lignes: LignePanier[];
  nombre: number;
  total: number;
  ajouter: (l: Omit<LignePanier, "cle" | "quantite"> & { quantite?: number }) => void;
  changerQuantite: (cle: string, quantite: number) => void;
  retirer: (cle: string) => void;
  vider: () => void;
};

const PanierContext = createContext<Contexte | null>(null);
const CLE_STOCKAGE = "nova-crepe-panier";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lignes, setLignes] = useState<LignePanier[]>([]);
  const [charge, setCharge] = useState(false);

  // Le panier est gardé dans le navigateur : il survit au rechargement de la page
  useEffect(() => {
    try {
      const sauve = localStorage.getItem(CLE_STOCKAGE);
      if (sauve) setLignes(JSON.parse(sauve));
    } catch {}
    setCharge(true);
  }, []);
  useEffect(() => {
    if (charge) {
      try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify(lignes)); } catch {}
    }
  }, [lignes, charge]);

  const ajouter = useCallback<Contexte["ajouter"]>((l) => {
    setLignes((courantes) => {
      const quantite = l.quantite ?? 1;
      const existante = l.type === "menu" ? courantes.find((x) => x.type === "menu" && x.crepeId === l.crepeId) : undefined;
      if (existante) {
        return courantes.map((x) => (x === existante ? { ...x, quantite: Math.min(10, x.quantite + quantite) } : x));
      }
      return [...courantes, { ...l, quantite, cle: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }];
    });
  }, []);

  const valeur = useMemo<Contexte>(
    () => ({
      charge,
      lignes,
      nombre: lignes.reduce((s, l) => s + l.quantite, 0),
      total: Math.round(lignes.reduce((s, l) => s + l.prixUnitaire * l.quantite, 0) * 100) / 100,
      ajouter,
      changerQuantite: (cle, quantite) =>
        setLignes((c) => c.map((l) => (l.cle === cle ? { ...l, quantite: Math.max(1, Math.min(10, quantite)) } : l))),
      retirer: (cle) => setLignes((c) => c.filter((l) => l.cle !== cle)),
      vider: () => setLignes([]),
    }),
    [lignes, charge, ajouter]
  );

  return <PanierContext.Provider value={valeur}>{children}</PanierContext.Provider>;
}

export function usePanier() {
  const ctx = useContext(PanierContext);
  if (!ctx) throw new Error("usePanier doit être utilisé dans CartProvider");
  return ctx;
}