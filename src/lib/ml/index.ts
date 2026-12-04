import { prisma } from "@/lib/prisma";
import { chargerConsommation, chargerTransactions } from "@/lib/reco-data";
import { reglesAssociation } from "@/lib/ml/associations";
import { prevoirIngredient } from "@/lib/ml/prevision";
import { METRIQUES_INTENTION } from "@/lib/ml/intention";

// Résultats des trois modules de machine learning, pour le tableau de bord de l'administrateur
export async function calculerML() {
  const [{ transactions, noms }, consommation, ingredients] = await Promise.all([
    chargerTransactions(),
    chargerConsommation(30),
    prisma.ingredient.findMany({ select: { id: true, nom: true, quantiteStock: true, seuilAlerte: true }, orderBy: { nom: "asc" } }),
  ]);

  const associations = reglesAssociation(transactions)
    .slice(0, 8)
    .map((r) => ({ ...r, si: noms.get(r.si) ?? r.si, alors: noms.get(r.alors) ?? r.alors }));

  const previsions = ingredients
    .map((i) => ({
      id: i.id,
      nom: i.nom,
      quantiteStock: i.quantiteStock,
      seuilAlerte: i.seuilAlerte,
      ...prevoirIngredient(consommation.get(i.id) ?? Array(30).fill(0), i.quantiteStock, i.seuilAlerte),
    }))
    .sort((a, b) => (a.joursRestants ?? Infinity) - (b.joursRestants ?? Infinity));

  const evalues = previsions.filter((p) => p.erreurModele !== null && p.erreurReference !== null);
  const moyenne = (f: (p: (typeof evalues)[number]) => number) => (evalues.length === 0 ? null : Math.round((evalues.reduce((s, p) => s + f(p), 0) / evalues.length) * 100) / 100);

  return {
    intention: METRIQUES_INTENTION,
    associations: { transactions: transactions.length, regles: associations },
    prevision: {
      ingredients: previsions,
      erreurModele: moyenne((p) => p.erreurModele!),
      erreurReference: moyenne((p) => p.erreurReference!),
    },
  };
}