import { prisma } from "@/lib/prisma";
import { lireTags } from "@/lib/ingredients";
import type { IngredientReco } from "@/lib/recommandation";
import { affinites, reglesAssociation } from "@/lib/ml/associations";

// Ingrédients utilisables (disponibles et en stock) au format du moteur de recommandation
export async function chargerIngredientsReco(): Promise<IngredientReco[]> {
  const ingredients = await prisma.ingredient.findMany({
    where: { disponible: true, quantiteStock: { gt: 0 } },
    include: { allergenes: { select: { id: true } } },
  });
  return ingredients.map((i) => ({
    id: i.id,
    nom: i.nom,
    categorie: i.categorie,
    type: i.type,
    tags: lireTags(i.tags),
    legerete: i.legerete,
    prix: i.prix,
    allergenIds: i.allergenes.map((a) => a.id),
  }));
}

// Popularité : combien de fois chaque ingrédient a été commandé (valeur entre 0 et 1)
export async function chargerPopularite(): Promise<Map<number, number>> {
  const lignes = await prisma.orderItem.findMany({
    take: 500,
    orderBy: { id: "desc" },
    select: {
      quantite: true,
      ingredients: { select: { ingredientId: true, quantite: true } },
      crepe: { select: { ingredients: { select: { ingredientId: true, quantite: true } } } },
    },
  });
  const compte = new Map<number, number>();
  for (const l of lignes) {
    const composition = l.crepe ? l.crepe.ingredients : l.ingredients;
    for (const c of composition) {
      compte.set(c.ingredientId, (compte.get(c.ingredientId) ?? 0) + l.quantite * c.quantite);
    }
  }
  const max = Math.max(0, ...compte.values());
  return new Map([...compte].map(([id, n]) => [id, max > 0 ? n / max : 0]));
}

// Pour le module M2 : une « transaction » = les ingrédients d'une ligne de commande (sans la base, présente partout)
export async function chargerTransactions(): Promise<{ transactions: string[][]; noms: Map<string, string> }> {
  const lignes = await prisma.orderItem.findMany({
    select: {
      ingredients: { select: { ingredient: { select: { id: true, nom: true, categorie: true } } } },
      crepe: { select: { ingredients: { select: { ingredient: { select: { id: true, nom: true, categorie: true } } } } } },
    },
  });
  const noms = new Map<string, string>();
  const transactions = lignes
    .map((l) => (l.crepe ? l.crepe.ingredients : l.ingredients).map((c) => c.ingredient).filter((i) => i.categorie !== "base"))
    .map((ings) => ings.map((i) => { noms.set(String(i.id), i.nom); return String(i.id); }))
    .filter((t) => t.length > 0);
  return { transactions, noms };
}

// Pour le module M3 : consommation de chaque ingrédient par jour sur les 30 derniers jours (du plus ancien au plus récent)
export async function chargerConsommation(jours = 30): Promise<Map<number, number[]>> {
  const maintenant = Date.now();
  const debut = new Date(maintenant - jours * 24 * 3600 * 1000);
  const sorties = await prisma.stockMovement.findMany({
    where: { quantite: { lt: 0 }, date: { gte: debut } },
    select: { ingredientId: true, quantite: true, date: true },
  });
  const conso = new Map<number, number[]>();
  for (const s of sorties) {
    const jour = Math.min(jours - 1, Math.max(0, jours - 1 - Math.floor((maintenant - s.date.getTime()) / (24 * 3600 * 1000))));
    if (!conso.has(s.ingredientId)) conso.set(s.ingredientId, Array(jours).fill(0));
    conso.get(s.ingredientId)![jour] += -s.quantite;
  }
  return conso;
}

// Affinités apprises des commandes (module M2), au format attendu par le moteur de recommandation
export async function chargerAffinites(): Promise<Map<string, number>> {
  const { transactions } = await chargerTransactions();
  return affinites(reglesAssociation(transactions));
}