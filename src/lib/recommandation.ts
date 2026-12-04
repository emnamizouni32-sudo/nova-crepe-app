// Moteur de recommandation par règles (niveau 1 du cahier des charges).
// Fonctions pures : elles ne touchent pas à la base, donc faciles à tester.

export type IngredientReco = {
  id: number;
  nom: string;
  categorie: string;
  type: string; // SUCRE, SALE ou NEUTRE
  tags: string[];
  legerete: number; // 1 = copieux ... 5 = très léger
  prix: number;
  allergenIds: number[];
};

export type Souhait = {
  type?: "SUCRE" | "SALE";
  tags: string[];
  legerete: number;
};

export type Proposition = {
  nom: string;
  type: "SUCRE" | "SALE" | "NEUTRE";
  ingredients: { id: number; nom: string; quantite: number }[];
  prix: number;
  score: number;
  raisons: string[];
};

const GARNITURES = ["garniture", "fruit", "légume"];
const SUPPLEMENTS = ["supplément"];

const arrondir = (n: number) => Math.round(n * 100) / 100;

// Combinaisons de 1 ou 2 éléments
function combinaisons<T>(liste: T[]): T[][] {
  const r: T[][] = liste.map((x) => [x]);
  for (let i = 0; i < liste.length; i++) {
    for (let j = i + 1; j < liste.length; j++) r.push([liste[i], liste[j]]);
  }
  return r;
}

function typeDe(ings: IngredientReco[]): "SUCRE" | "SALE" | "NEUTRE" | null {
  const sucre = ings.some((i) => i.type === "SUCRE");
  const sale = ings.some((i) => i.type === "SALE");
  if (sucre && sale) return null; // mélange sucré-salé : on l'écarte
  return sucre ? "SUCRE" : sale ? "SALE" : "NEUTRE";
}

export function recommander(params: {
  ingredients: IngredientReco[]; // déjà limités aux ingrédients utilisables (disponibles et en stock)
  allergenesInterdits: number[];
  souhait: Souhait;
  popularite?: Map<number, number>; // ingrédient -> valeur entre 0 et 1
  affinites?: Map<string, number>; // « id1-id2 » (ids triés) -> affinité apprise des commandes (module M2)
  max?: number;
}): Proposition[] {
  const { souhait, popularite = new Map(), affinites = new Map(), max = 3 } = params;
  const interdits = new Set(params.allergenesInterdits);

  // Étape 2 : exclure tout ingrédient contenant un allergène du client
  const surs = params.ingredients.filter((i) => !i.allergenIds.some((a) => interdits.has(a)));

  const bases = surs.filter((i) => i.categorie === "base");
  let garnitures = surs.filter((i) => GARNITURES.includes(i.categorie));
  let supplements = surs.filter((i) => SUPPLEMENTS.includes(i.categorie));

  // Si le client veut du sucré, on garde les garnitures sucrées ou neutres (idem pour le salé)
  if (souhait.type) {
    const compatibles = (i: IngredientReco) => i.type === souhait.type || i.type === "NEUTRE";
    const g = garnitures.filter(compatibles);
    if (g.length > 0) garnitures = g;
    supplements = supplements.filter(compatibles);
  }
  if (bases.length === 0 || garnitures.length === 0) return [];

  const candidats: Proposition[] = [];
  const options: (IngredientReco | null)[] = [null, ...supplements];

  for (const base of bases) {
    for (const garn of combinaisons(garnitures)) {
      for (const extra of options) {
        const composition = [base, ...garn, ...(extra ? [extra] : [])];
        const type = typeDe([...garn, ...(extra ? [extra] : [])]);
        if (type === null) continue;

        // Étape 4 : score sur 100 (type 40, mots-clés 30, légèreté 20, popularité et affinité 10)
        const raisons: string[] = [];
        let scoreType = 20; // pas de préférence : la moitié des points
        if (souhait.type) {
          scoreType = type === souhait.type ? 40 : type === "NEUTRE" ? 20 : 0;
        }
        if (type !== "NEUTRE") raisons.push(type === "SUCRE" ? "Sucrée" : "Salée");

        const tagsCrepe = new Set(composition.flatMap((i) => i.tags));
        let scoreTags = 15;
        if (souhait.tags.length > 0) {
          const trouves = souhait.tags.filter((t) => tagsCrepe.has(t));
          scoreTags = (30 * trouves.length) / souhait.tags.length;
          if (trouves.length > 0) raisons.push(`Avec ${trouves.join(" et ")}`);
        }

        const moyenneLegerete = composition.reduce((s, i) => s + i.legerete, 0) / composition.length;
        const scoreLegerete = Math.max(0, 20 * (1 - Math.abs(moyenneLegerete - souhait.legerete) / 4));
        raisons.push(moyenneLegerete >= 3.75 ? "Légère" : moyenneLegerete <= 2.25 ? "Gourmande" : "Équilibrée");

        const pop = composition.reduce((s, i) => s + (popularite.get(i.id) ?? 0), 0) / composition.length;
        if (pop >= 0.6) raisons.push("Très demandée");

        // Affinité apprise (M2) : les ingrédients de cette crêpe sont-ils souvent commandés ensemble ?
        const sansBase = composition.filter((i) => i.categorie !== "base");
        const paires: number[] = [];
        for (let a = 0; a < sansBase.length; a++) {
          for (let b = a + 1; b < sansBase.length; b++) {
            const cle = [sansBase[a].id, sansBase[b].id].sort((x, y) => x - y).join("-");
            paires.push(affinites.get(cle) ?? 0);
          }
        }
        const aff = paires.length > 0 ? paires.reduce((s, v) => s + v, 0) / paires.length : 0;
        if (aff >= 0.3) raisons.push("Souvent commandée ensemble");

        // Popularité et affinité se partagent les 10 derniers points
        const score = Math.round(scoreType + scoreTags + scoreLegerete + 5 * pop + 5 * aff);
        candidats.push({
          nom: `Crêpe ${[...garn, ...(extra ? [extra] : [])].map((i) => i.nom.toLowerCase()).join(" et ")}`,
          type,
          ingredients: composition.map((i) => ({ id: i.id, nom: i.nom, quantite: 1 })),
          prix: arrondir(composition.reduce((s, i) => s + i.prix, 0)),
          score,
          raisons,
        });
      }
    }
  }

  // Étape 5 : trier et garder les meilleures propositions (sans doublons)
  candidats.sort((a, b) => b.score - a.score || a.prix - b.prix || a.nom.localeCompare(b.nom));
  const vues = new Set<string>();
  const resultat: Proposition[] = [];
  for (const c of candidats) {
    const cle = c.ingredients.map((i) => i.id).sort((x, y) => x - y).join("-");
    if (vues.has(cle)) continue;
    vues.add(cle);
    resultat.push(c);
    if (resultat.length >= max) break;
  }
  return resultat;
}