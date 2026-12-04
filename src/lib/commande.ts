// Outils communs aux commandes (utilisables côté serveur ET côté navigateur)

export const STATUTS = ["RECUE", "EN_PREPARATION", "PRETE", "TERMINEE"] as const;
export type Statut = (typeof STATUTS)[number];

export const LIBELLE_STATUT: Record<Statut, string> = {
  RECUE: "Reçue",
  EN_PREPARATION: "En préparation",
  PRETE: "Prête",
  TERMINEE: "Terminée",
};

export const LIBELLE_MODE: Record<string, string> = {
  SUR_PLACE: "Sur place",
  A_EMPORTER: "À emporter",
};

// Le statut avance toujours d'une seule étape : reçue > en préparation > prête > terminée
export function statutSuivant(statut: string): Statut | null {
  const i = STATUTS.indexOf(statut as Statut);
  return i >= 0 && i < STATUTS.length - 1 ? STATUTS[i + 1] : null;
}

export const arrondir = (n: number) => Math.round(n * 100) / 100;