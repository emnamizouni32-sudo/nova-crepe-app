// Comprend une phrase libre du client avec des règles simples :
// « Je veux quelque chose de sucré, pas trop lourd, avec du chocolat et des fruits »

export type PhraseComprise = {
  type?: "SUCRE" | "SALE";
  tags: string[];
  legerete?: number;
  compris: string[]; // ce que l'application a compris, pour l'afficher au client
};

const normaliser = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function interpreterPhrase(texte: string, tagsConnus: string[]): PhraseComprise {
  const t = normaliser(texte);
  const compris: string[] = [];
  const resultat: PhraseComprise = { tags: [], compris };

  const sucre = /\b(sucre|sucree|sucres|dessert|gouter)\b/.test(t);
  const sale = /\b(sale|salee|sales|repas|dejeuner|diner)\b/.test(t);
  if (sucre && !sale) { resultat.type = "SUCRE"; compris.push("sucré"); }
  if (sale && !sucre) { resultat.type = "SALE"; compris.push("salé"); }

  if (/pas (trop )?(lourd|copieux|calorique)|\b(leger|legere|legers|legeres|light)\b/.test(t)) {
    resultat.legerete = 5; compris.push("léger");
  } else if (/\b(copieux|copieuse|lourd|lourde|gourmand|gourmande|genereux|consistant|consistante)\b/.test(t)) {
    resultat.legerete = 2; compris.push("copieux");
  }

  for (const tag of tagsConnus) {
    const base = normaliser(tag).replace(/s$/, "");
    if (base.length >= 3 && new RegExp(`\\b${echapper(base)}s?\\b`).test(t)) {
      resultat.tags.push(tag);
      compris.push(tag);
    }
  }
  return resultat;
}