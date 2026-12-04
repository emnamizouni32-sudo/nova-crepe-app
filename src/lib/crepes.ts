// Met une crêpe du menu sous la forme renvoyée par l'API

export const INCLUDE_CREPE = {
  ingredients: {
    orderBy: { id: "asc" as const },
    include: { ingredient: { include: { allergenes: true } } },
  },
};

type CrepeDb = {
  id: number;
  nom: string;
  description: string;
  prix: number;
  disponible: boolean;
  ingredients: {
    quantite: number;
    ingredient: {
      id: number;
      nom: string;
      categorie: string;
      disponible: boolean;
      quantiteStock: number;
      allergenes: { id: number; nom: string }[];
    };
  }[];
};

// interdits : les allergènes du client connecté (pour signaler les crêpes incompatibles)
export function formaterCrepe(c: CrepeDb, interdits?: Set<number>) {
  const allergenes = [...new Set(c.ingredients.flatMap((l) => l.ingredient.allergenes.map((a) => a.nom)))].sort();
  const conflits = interdits
    ? [...new Set(c.ingredients.flatMap((l) => l.ingredient.allergenes.filter((a) => interdits.has(a.id)).map((a) => a.nom)))].sort()
    : [];
  return {
    id: c.id,
    nom: c.nom,
    description: c.description,
    prix: c.prix,
    disponible: c.disponible,
    allergenes,
    conflits, // allergènes du client présents dans cette crêpe
    compatible: conflits.length === 0,
    epuisee: c.ingredients.some((l) => !l.ingredient.disponible || l.ingredient.quantiteStock < l.quantite),
    ingredients: c.ingredients.map((l) => ({
      id: l.ingredient.id,
      nom: l.ingredient.nom,
      categorie: l.ingredient.categorie,
      quantite: l.quantite,
    })),
  };
}