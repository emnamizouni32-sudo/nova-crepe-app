// Teste les recommandations. Serveur lancé (npm run dev), puis : node scripts/test-reco.mjs
import { inscrire, creerAdmin, t, titre, fin } from "./_aide.mjs";

const A = (await creerAdmin()).cookie;
const C = (await inscrire("client")).cookie;
const LAIT = ["Pâte à crêpe", "Pâte sans gluten", "Chantilly", "Fromage râpé", "Pâte à tartiner noisette"];

titre("Accès");
await t("1. Sans session", "GET", "/api/recommendations", { attendu: 401 });
await t("2. ADMIN -> recommandations", "GET", "/api/recommendations", { cookie: A, attendu: 403 });

titre("Moteur de règles");
await t("3. Sucré, chocolat et fruits, léger", "GET", "/api/recommendations?type=SUCRE&tags=chocolat,fruits&legerete=4", { cookie: C, attendu: 200,
  verif: (j) => {
    const p = j.propositions;
    if (p.length < 1 || p.length > 3) return `nombre de propositions : ${p.length}`;
    if (!p.every((x) => x.type === "SUCRE")) return "une proposition n'est pas sucrée";
    if (!p.every((x) => x.ingredients.some((i) => i.nom.startsWith("Pâte")))) return "une proposition n'a pas de base";
    if (!p.every((x, k) => k === 0 || p[k - 1].score >= x.score)) return "scores non triés";
    if (!p.every((x) => x.score >= 0 && x.score <= 100)) return "score hors de 0 à 100";
    return true;
  } });
await t("4. Salé", "GET", "/api/recommendations?type=SALE", { cookie: C, attendu: 200,
  verif: (j) => j.propositions.length > 0 && j.propositions.every((x) => x.type === "SALE") ? true : "propositions salées attendues" });

const allergenes = await t("5. Allergènes", "GET", "/api/allergens", { cookie: C, attendu: 200 });
const lait = allergenes.find((a) => a.nom === "Lait");
const poisson = allergenes.find((a) => a.nom === "Poisson");
await t("6. Profil : allergique au lait et au poisson", "PATCH", "/api/profile/preferences", { cookie: C, attendu: 200,
  corps: { allergenes: [lait.id, poisson.id] } });
await t("7. Aucun ingrédient à base de lait proposé", "GET", "/api/recommendations?type=SUCRE", { cookie: C, attendu: 200,
  verif: (j) => j.propositions.length > 0 && !j.propositions.some((p) => p.ingredients.some((i) => LAIT.includes(i.nom)))
    ? true : "un ingrédient contenant du lait est proposé (ou aucune proposition)" });
await t("8. Aucun poisson proposé (salé)", "GET", "/api/recommendations?type=SALE", { cookie: C, attendu: 200,
  verif: (j) => !j.propositions.some((p) => p.ingredients.some((i) => i.nom === "Thon")) ? true : "du thon est proposé" });
await t("9. Le profil sert de valeurs par défaut", "PATCH", "/api/profile/preferences", { cookie: C, attendu: 200,
  corps: { typePrefere: "SALE", tagsFavoris: ["légume"] } });
await t("10. Sans paramètre : salé et légumes", "GET", "/api/recommendations", { cookie: C, attendu: 200,
  verif: (j) => j.souhait.type === "SALE" && j.propositions.every((p) => p.type === "SALE") ? true : "le profil n'est pas utilisé" });

titre("Phrase libre");
await t("11. Phrase trop courte", "POST", "/api/recommendations/phrase", { cookie: C, attendu: 400, corps: { texte: "a" } });
await t("12. ADMIN -> phrase", "POST", "/api/recommendations/phrase", { cookie: A, attendu: 403, corps: { texte: "du sucré" } });
const C2 = (await inscrire("client")).cookie;
await t("13. « sucré, pas trop lourd, chocolat et fruits »", "POST", "/api/recommendations/phrase", { cookie: C2, attendu: 200,
  corps: { texte: "Je veux quelque chose de sucré, pas trop lourd, avec du chocolat et des fruits." },
  verif: (j) => j.souhait.type === "SUCRE" && j.souhait.legerete === 5 && j.souhait.tags.includes("chocolat")
    && j.souhait.tags.includes("fruits") && j.propositions.length > 0 ? true : `souhait compris : ${JSON.stringify(j.souhait)}` });
await t("14. Phrase salée avec fromage", "POST", "/api/recommendations/phrase", { cookie: C2, attendu: 200,
  corps: { texte: "Un truc salé et copieux avec du fromage" },
  verif: (j) => j.souhait.type === "SALE" && j.souhait.legerete === 2 && j.souhait.tags.includes("fromage") ? true : `souhait compris : ${JSON.stringify(j.souhait)}` });
await fin();