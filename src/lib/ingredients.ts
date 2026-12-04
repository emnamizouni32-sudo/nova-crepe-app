// Petits outils partagés par les routes des ingrédients

type IngredientDb = {
  id: number;
  nom: string;
  categorie: string;
  type: string;
  tags: string;
  legerete: number;
  prix: number;
  quantiteStock: number;
  seuilAlerte: number;
  disponible: boolean;
  allergenes: { id: number; nom: string }[];
};

// En base, les tags sont du texte JSON : on les renvoie sous forme de liste
export function lireTags(texte: string): string[] {
  try {
    const v = JSON.parse(texte);
    return Array.isArray(v) ? v.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}

// Vue du CLIENT : jamais les quantités en stock
export function versClient(i: IngredientDb) {
  return {
    id: i.id,
    nom: i.nom,
    categorie: i.categorie,
    type: i.type,
    tags: lireTags(i.tags),
    legerete: i.legerete,
    prix: i.prix,
    allergenes: i.allergenes,
  };
}

// Vue de l'ADMIN : tout, avec l'alerte de stock
export function versAdmin(i: IngredientDb) {
  return {
    ...versClient(i),
    quantiteStock: i.quantiteStock,
    seuilAlerte: i.seuilAlerte,
    disponible: i.disponible,
    enAlerte: i.quantiteStock <= i.seuilAlerte,
  };
}

// Lit l'identifiant dans l'adresse : "12" -> 12, "abc" -> null
export function lireId(texte: string): number | null {
  const n = Number(texte);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Code d'erreur Prisma (P2002 = doublon, P2003 = lien bloquant, P2025 = introuvable)
export function codePrisma(e: unknown): string | null {
  return typeof e === "object" && e !== null && "code" in e && typeof e.code === "string" ? e.code : null;
}