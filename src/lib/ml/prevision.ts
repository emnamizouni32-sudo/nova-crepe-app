// Module M3 : prévision de la demande par régression linéaire.
// À partir de la consommation de chaque jour, on prévoit les jours suivants,
// puis on en déduit les jours restants avant rupture et la quantité à commander.

export function regressionLineaire(y: number[]): { a: number; b: number } {
  const n = y.length;
  if (n === 0) return { a: 0, b: 0 };
  const moyX = (n - 1) / 2;
  const moyY = y.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let den = 0;
  for (let x = 0; x < n; x++) {
    num += (x - moyX) * (y[x] - moyY);
    den += (x - moyX) ** 2;
  }
  const b = den === 0 ? 0 : num / den;
  return { a: moyY - b * moyX, b };
}

const moyenne = (v: number[]) => (v.length === 0 ? 0 : v.reduce((s, x) => s + x, 0) / v.length);
const mae = (reel: number[], prevu: number[]) => moyenne(reel.map((r, i) => Math.abs(r - prevu[i])));
const arrondir = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export type Prevision = {
  moyenneParJour: number; // consommation moyenne observée
  tendance: number; // pente de la droite : > 0 = la demande augmente
  prevuParJour: number; // consommation moyenne prévue pour les prochains jours
  joursRestants: number | null; // stock / consommation prévue (null si aucune consommation)
  quantiteConseillee: number; // à commander pour tenir 14 jours en gardant le seuil d'alerte
  erreurModele: number | null; // erreur moyenne de la régression sur les 7 derniers jours (test)
  erreurReference: number | null; // erreur de la simple moyenne sur les mêmes jours
};

export function prevoirIngredient(conso: number[], stock: number, seuil: number): Prevision {
  const n = conso.length;
  const { a, b } = regressionLineaire(conso);
  const futur = Array.from({ length: 14 }, (_, k) => Math.max(0, a + b * (n + k)));
  const prevuParJour = moyenne(futur.slice(0, 7));

  // Évaluation honnête : on s'entraîne sans les 7 derniers jours, puis on compare aux valeurs réelles
  let erreurModele: number | null = null;
  let erreurReference: number | null = null;
  if (n >= 21) {
    const appr = conso.slice(0, n - 7);
    const test = conso.slice(n - 7);
    const m = regressionLineaire(appr);
    erreurModele = arrondir(mae(test, test.map((_, k) => Math.max(0, m.a + m.b * (appr.length + k)))));
    erreurReference = arrondir(mae(test, test.map(() => moyenne(appr))));
  }

  return {
    moyenneParJour: arrondir(moyenne(conso)),
    tendance: arrondir(b, 3),
    prevuParJour: arrondir(prevuParJour),
    joursRestants: prevuParJour > 0.01 ? arrondir(stock / prevuParJour, 1) : null,
    quantiteConseillee: Math.max(0, Math.ceil(futur.reduce((s, v) => s + v, 0) + seuil - stock)),
    erreurModele,
    erreurReference,
  };
}