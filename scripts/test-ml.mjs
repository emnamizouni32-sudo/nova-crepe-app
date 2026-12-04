// Teste les 3 modules de machine learning. Serveur lancé (npm run dev), puis : node scripts/test-ml.mjs
import { creerAdmin, inscrire, t, titre, fin } from "./_aide.mjs";

const A = (await creerAdmin()).cookie;
const C = (await inscrire("client")).cookie;

titre("Accès");
await t("1. CLIENT -> résultats ML", "GET", "/api/ml", { cookie: C, attendu: 403 });
await t("2. Sans session", "GET", "/api/ml", { attendu: 401 });

titre("M1 : Naive Bayes (phrase libre)");
await t("3. Métriques du modèle", "GET", "/api/ml", { cookie: A, attendu: 200,
  verif: (j) => j.intention.type.exactitude > j.intention.type.reference && j.intention.legerete.exactitude > j.intention.legerete.reference
    ? true : "le modèle ne bat pas la base de référence" });
await t("4. « sucré, pas trop lourd, chocolat et fruits »", "POST", "/api/recommendations/phrase", { cookie: C, attendu: 200,
  corps: { texte: "Je veux quelque chose de sucré, pas trop lourd, avec du chocolat et des fruits." },
  verif: (j) => j.souhait.type === "SUCRE" && j.souhait.legerete === 5 && j.souhait.tags.includes("chocolat") && j.propositions.length > 0
    ? true : JSON.stringify(j.souhait) });
await t("5. « copieux, salé, fromage »", "POST", "/api/recommendations/phrase", { cookie: C, attendu: 200,
  corps: { texte: "j'ai très faim, un repas bien garni avec du fromage" },
  verif: (j) => j.souhait.type === "SALE" && j.souhait.legerete === 2 ? true : JSON.stringify(j.souhait) });
await t("6. Phrase sans préférence", "POST", "/api/recommendations/phrase", { cookie: C, attendu: 200,
  corps: { texte: "surprenez-moi" }, verif: (j) => j.propositions.length > 0 && j.intention.type.classe === "NEUTRE" ? true : JSON.stringify(j.intention) });

titre("M2 : règles d'association");
await t("7. Règles apprises des commandes", "GET", "/api/ml", { cookie: A, attendu: 200,
  verif: (j) => {
    const a = j.associations;
    if (a.transactions < 50) return "pas assez de commandes : lance npx tsx prisma/simuler.ts";
    if (a.regles.length === 0) return "aucune règle trouvée";
    if (!a.regles.every((r) => r.lift >= 1 && r.confiance > 0 && r.confiance <= 1)) return "valeurs incohérentes";
    return true;
  } });

titre("M3 : prévision de la demande");
await t("8. Prévisions par ingrédient", "GET", "/api/ml", { cookie: A, attendu: 200,
  verif: (j) => {
    const p = j.prevision.ingredients;
    if (p.length === 0) return "aucune prévision";
    if (!p.every((x) => x.quantiteConseillee >= 0 && x.prevuParJour >= 0)) return "valeurs négatives";
    const avecConso = p.filter((x) => x.moyenneParJour > 0);
    if (avecConso.length < 5) return "pas assez d'ingrédients consommés : lance npx tsx prisma/simuler.ts";
    if (j.prevision.erreurModele === null) return "pas d'évaluation (il faut au moins 21 jours de données)";
    return true;
  } });
await fin();