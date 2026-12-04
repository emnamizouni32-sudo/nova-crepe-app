// Module M2 : règles d'association apprises des commandes (« ceux qui prennent X ajoutent souvent Y »).
// Mesures classiques : support, confiance et lift.

export type Regle = {
  si: string;
  alors: string;
  support: number; // part des commandes contenant les deux
  confiance: number; // parmi les commandes avec « si », part qui ont aussi « alors »
  lift: number; // > 1 : les deux apparaissent ensemble plus souvent que par hasard
  effectif: number; // nombre de commandes contenant les deux
};

export function reglesAssociation(
  transactions: string[][],
  options: { supportMin?: number; confianceMin?: number; liftMin?: number } = {}
): Regle[] {
  const { supportMin = 0.03, confianceMin = 0.2, liftMin = 1.05 } = options;
  const n = transactions.length;
  if (n === 0) return [];

  const compteElement = new Map<string, number>();
  const comptePaire = new Map<string, number>();
  for (const t of transactions) {
    const uniques = [...new Set(t)].sort();
    for (const a of uniques) compteElement.set(a, (compteElement.get(a) ?? 0) + 1);
    for (let i = 0; i < uniques.length; i++) {
      for (let j = i + 1; j < uniques.length; j++) {
        const cle = `${uniques[i]}\u0000${uniques[j]}`;
        comptePaire.set(cle, (comptePaire.get(cle) ?? 0) + 1);
      }
    }
  }

  const regles: Regle[] = [];
  for (const [cle, nAB] of comptePaire) {
    const [a, b] = cle.split("\u0000");
    const support = nAB / n;
    if (support < supportMin) continue;
    const nA = compteElement.get(a)!;
    const nB = compteElement.get(b)!;
    // Une règle dans chaque sens
    for (const [si, alors, nSi, nAlors] of [[a, b, nA, nB], [b, a, nB, nA]] as [string, string, number, number][]) {
      const confiance = nAB / nSi;
      const lift = confiance / (nAlors / n);
      if (confiance >= confianceMin && lift >= liftMin) {
        regles.push({ si, alors, support, confiance, lift, effectif: nAB });
      }
    }
  }
  return regles.sort((x, y) => y.lift - x.lift || y.confiance - x.confiance || x.si.localeCompare(y.si));
}

// Affinité entre deux ingrédients, de 0 (aucun lien) à 1 (très liés), à partir du lift
export function affinites(regles: Regle[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of regles) {
    const cle = [r.si, r.alors].sort().join("-");
    m.set(cle, Math.max(m.get(cle) ?? 0, Math.min(1, (r.lift - 1) / 2)));
  }
  return m;
}