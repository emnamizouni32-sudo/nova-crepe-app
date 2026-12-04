// Formes des données renvoyées par l'API (utilisées par les pages)

export type Allergene = { id: number; nom: string };

export type IngredientClient = {
  id: number; nom: string; categorie: string; type: string; tags: string[]; legerete: number; prix: number; allergenes: Allergene[];
};
export type IngredientAdmin = IngredientClient & { quantiteStock: number; seuilAlerte: number; disponible: boolean; enAlerte: boolean };

export type Crepe = {
  id: number; nom: string; description: string; prix: number; disponible: boolean; allergenes: string[]; conflits: string[];
  compatible: boolean; epuisee: boolean; ingredients: { id: number; nom: string; categorie: string; quantite: number }[];
};

export type Proposition = {
  nom: string; type: string; score: number; prix: number; raisons: string[]; ingredients: { id: number; nom: string; quantite: number }[];
};

export type LigneCommande = {
  id: number; crepeId: number | null; quantite: number; prixUnitaire: number; nom: string; personnalisee: boolean;
  ingredients: { ingredientId: number; nom: string; quantite: number }[];
};
export type Commande = {
  id: number; statut: string; total: number; mode: string; dateCreation: string; dateMiseAJour: string;
  client: { nom: string; email: string }; items: LigneCommande[];
};

export type Preferences = { typePrefere: string; niveauLegerete: number; tagsFavoris: string[]; allergenes: number[] };

export type Mouvement = { id: number; quantite: number; raison: string; date: string };

export type PrevisionIngredient = {
  id: number; nom: string; quantiteStock: number; seuilAlerte: number; moyenneParJour: number; tendance: number;
  prevuParJour: number; joursRestants: number | null; quantiteConseillee: number;
};