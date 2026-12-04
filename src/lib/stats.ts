import { prisma } from "@/lib/prisma";
import { STATUTS, arrondir } from "@/lib/commande";

// Tous les indicateurs sont calculés ICI, côté serveur, à partir de la base (jamais codés en dur)
export async function calculerStats() {
  const maintenant = new Date();
  const il7jours = new Date(maintenant.getTime() - 7 * 24 * 3600 * 1000);
  const il30jours = new Date(maintenant.getTime() - 30 * 24 * 3600 * 1000);

  const [totalCommandes, commandes30j, somme, clients, parStatutBrut, recentes, derniereCommandes, lignes, ingredients] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { dateCreation: { gte: il30jours } } }),
      prisma.order.aggregate({ _sum: { total: true } }),
      prisma.user.count({ where: { role: "CLIENT" } }),
      prisma.order.groupBy({ by: ["statut"], _count: { _all: true } }),
      prisma.order.findMany({ where: { dateCreation: { gte: il7jours } }, select: { dateCreation: true, total: true } }),
      prisma.order.findMany({
        take: 5,
        orderBy: { dateCreation: "desc" },
        select: { id: true, statut: true, total: true, dateCreation: true, user: { select: { nom: true } } },
      }),
      prisma.orderItem.findMany({
        select: {
          quantite: true,
          crepe: { select: { nom: true, ingredients: { select: { quantite: true, ingredient: { select: { nom: true } } } } } },
          ingredients: { select: { quantite: true, ingredient: { select: { nom: true } } } },
        },
      }),
      prisma.ingredient.findMany({
        select: { id: true, nom: true, quantiteStock: true, seuilAlerte: true },
        orderBy: { nom: "asc" },
      }),
    ]);

  // Commandes par statut
  const parStatut = Object.fromEntries(STATUTS.map((s) => [s, 0])) as Record<string, number>;
  for (const g of parStatutBrut) parStatut[g.statut] = g._count._all;

  // Commandes des 7 derniers jours (un point par jour, même les jours sans commande)
  const jours = Array.from({ length: 7 }, (_, k) => {
    const d = new Date(maintenant.getTime() - (6 - k) * 24 * 3600 * 1000);
    return { cle: d.toISOString().slice(0, 10), date: d, commandes: 0, chiffreAffaires: 0 };
  });
  for (const c of recentes) {
    const j = jours.find((x) => x.cle === c.dateCreation.toISOString().slice(0, 10));
    if (j) { j.commandes += 1; j.chiffreAffaires += c.total; }
  }

  // Crêpes les plus demandées et ingrédients les plus utilisés
  const crepes = new Map<string, number>();
  const usage = new Map<string, number>();
  for (const l of lignes) {
    const nom = l.crepe?.nom ?? "Crêpe personnalisée";
    crepes.set(nom, (crepes.get(nom) ?? 0) + l.quantite);
    const composition = l.crepe ? l.crepe.ingredients : l.ingredients;
    for (const c of composition) {
      usage.set(c.ingredient.nom, (usage.get(c.ingredient.nom) ?? 0) + l.quantite * c.quantite);
    }
  }
  const top = (m: Map<string, number>) =>
    [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([nom, quantite]) => ({ nom, quantite: arrondir(quantite) }));

  return {
    totalCommandes,
    commandes30j,
    chiffreAffaires: arrondir(somme._sum.total ?? 0),
    clients,
    parStatut,
    parJour: jours.map((j) => ({ date: j.cle, commandes: j.commandes, chiffreAffaires: arrondir(j.chiffreAffaires) })),
    topCrepes: top(crepes),
    topIngredients: top(usage),
    alertes: ingredients
      .filter((i) => i.quantiteStock <= i.seuilAlerte)
      .map((i) => ({ id: i.id, nom: i.nom, quantiteStock: i.quantiteStock, seuilAlerte: i.seuilAlerte })),
    dernieresCommandes: derniereCommandes.map((c) => ({
      id: c.id, client: c.user.nom, statut: c.statut, total: c.total, dateCreation: c.dateCreation,
    })),
  };
}