// Module M1 : comprendre la phrase du client (Naive Bayes).
// Le modèle est ENTRAÎNÉ en Python (ml/entrainer_intention.py) puis exporté dans modele_intention.json :
// ici on ne fait que le calcul de prédiction, sans aucune bibliothèque.
import modeleJson from "./modele_intention.json";

type Nom = "type" | "legerete";
type Modele = {
  vocabulaire: Record<string, number>;
  classes: Record<Nom, string[]>;
  logPrior: Record<Nom, number[]>;
  logProb: Record<Nom, number[][]>;
  metriques: Record<Nom, { exactitude: number; reference: number; validationCroisee: number }>;
};
const modele = modeleJson as unknown as Modele;

export type Prediction = { classe: string; probabilite: number; probabilites: Record<string, number> };

// Même découpage que dans Python : minuscules, sans accents, mots de 2 lettres ou plus, plus les paires de mots
export function analyser(texte: string): string[] {
  const t = texte.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const mots = (t.match(/[a-z0-9]+/g) ?? []).filter((m) => m.length >= 2);
  return [...mots, ...mots.slice(1).map((m, i) => `${mots[i]} ${m}`)];
}

function compter(texte: string): Map<number, number> {
  const compte = new Map<number, number>();
  for (const jeton of analyser(texte)) {
    const i = modele.vocabulaire[jeton];
    if (i !== undefined) compte.set(i, (compte.get(i) ?? 0) + 1);
  }
  return compte;
}

export function predire(nom: Nom, texte: string): Prediction {
  const compte = compter(texte);
  const scores = modele.classes[nom].map((_, c) => {
    let s = modele.logPrior[nom][c];
    for (const [i, n] of compte) s += n * modele.logProb[nom][c][i];
    return s;
  });
  // Probabilités (softmax stable)
  const max = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - max));
  const somme = exps.reduce((a, b) => a + b, 0);
  const probabilites = Object.fromEntries(modele.classes[nom].map((c, k) => [c, exps[k] / somme]));
  const meilleur = modele.classes[nom].reduce((a, b) => (probabilites[a] >= probabilites[b] ? a : b));
  return { classe: meilleur, probabilite: probabilites[meilleur], probabilites };
}

export function predireIntention(texte: string) {
  return { type: predire("type", texte), legerete: predire("legerete", texte) };
}

export const METRIQUES_INTENTION = modele.metriques;