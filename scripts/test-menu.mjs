// Teste le menu des crêpes et le profil alimentaire. Serveur lancé (npm run dev), puis : node scripts/test-menu.mjs
import { creerAdmin, inscrire, t, titre, fin } from "./_aide.mjs";

const A = (await creerAdmin()).cookie;
const C = (await inscrire("client")).cookie;

titre("Menu : accès");
await t("1. Sans session -> menu", "GET", "/api/crepes", { attendu: 401 });
const menu = await t("2. CLIENT -> menu", "GET", "/api/crepes", { cookie: C, attendu: 200,
  verif: (j) => j.length >= 5 && j.every((c) => c.compatible === true && c.ingredients.length > 0) ? true : "menu vide ou incomplet" });
await t("3. CLIENT -> ajouter une crêpe", "POST", "/api/crepes", { cookie: C, attendu: 403, corps: { nom: "Pirate", prix: 1, ingredients: [{ ingredientId: 1 }] } });

titre("Menu : ajouter et modifier (admin)");
const ingredients = await t("4. Liste des ingrédients (admin)", "GET", "/api/ingredients", { cookie: A, attendu: 200 });
const pate = ingredients.find((i) => i.nom === "Pâte à crêpe");
const miel = ingredients.find((i) => i.nom === "Miel");
const sucre = ingredients.find((i) => i.nom === "Sucre");
const nom = `Crêpe test ${Date.now()}`;
await t("5. Prix négatif refusé", "POST", "/api/crepes", { cookie: A, attendu: 400, corps: { nom, prix: -2, ingredients: [{ ingredientId: pate.id }] } });
await t("6. Sans ingrédient refusé", "POST", "/api/crepes", { cookie: A, attendu: 400, corps: { nom, prix: 5, ingredients: [] } });
await t("7. Ingrédient inconnu refusé", "POST", "/api/crepes", { cookie: A, attendu: 400, corps: { nom, prix: 5, ingredients: [{ ingredientId: 999999 }] } });
await t("8. Ingrédient en double refusé", "POST", "/api/crepes", { cookie: A, attendu: 400,
  corps: { nom, prix: 5, ingredients: [{ ingredientId: pate.id }, { ingredientId: pate.id }] } });
const cree = await t("9. ADMIN -> ajouter une crêpe", "POST", "/api/crepes", { cookie: A, attendu: 201,
  corps: { nom, description: "Test", prix: 5.5, ingredients: [{ ingredientId: pate.id }, { ingredientId: miel.id, quantite: 2 }] },
  verif: (j) => j.ingredients.length === 2 && j.allergenes.includes("Lait") ? true : "ingrédients ou allergènes incorrects" });
await t("10. Même nom -> doublon", "POST", "/api/crepes", { cookie: A, attendu: 409, corps: { nom, prix: 5, ingredients: [{ ingredientId: pate.id }] } });
await t("11. Modifier le prix", "PATCH", `/api/crepes/${cree.id}`, { cookie: A, attendu: 200, corps: { prix: 6.25 },
  verif: (j) => j.prix === 6.25 && j.ingredients.length === 2 ? true : "prix ou ingrédients incorrects" });
await t("12. Remplacer les ingrédients", "PATCH", `/api/crepes/${cree.id}`, { cookie: A, attendu: 200,
  corps: { ingredients: [{ ingredientId: pate.id }, { ingredientId: miel.id }, { ingredientId: sucre.id }] },
  verif: (j) => j.ingredients.length === 3 ? true : "ingrédients non remplacés" });
await t("13. Modification vide refusée", "PATCH", `/api/crepes/${cree.id}`, { cookie: A, attendu: 400, corps: {} });
await t("14. Retirer du menu (indisponible)", "PATCH", `/api/crepes/${cree.id}`, { cookie: A, attendu: 200, corps: { disponible: false } });
await t("15. CLIENT ne la voit plus", "GET", "/api/crepes", { cookie: C, attendu: 200,
  verif: (j) => !j.some((c) => c.id === cree.id) ? true : "crêpe indisponible visible" });
await t("16. CLIENT -> détail d'une crêpe retirée", "GET", `/api/crepes/${cree.id}`, { cookie: C, attendu: 404 });
await t("17. ADMIN la voit toujours", "GET", `/api/crepes/${cree.id}`, { cookie: A, attendu: 200 });

titre("Profil alimentaire");
await t("18. CLIENT -> profil par défaut", "GET", "/api/profile/preferences", { cookie: C, attendu: 200,
  verif: (j) => j.typePrefere === "NEUTRE" && j.niveauLegerete === 3 && j.allergenes.length === 0 ? true : "profil par défaut incorrect" });
await t("19. ADMIN -> profil", "GET", "/api/profile/preferences", { cookie: A, attendu: 403 });
const allergenes = await t("20. Liste des allergènes", "GET", "/api/allergens", { cookie: C, attendu: 200 });
const lait = allergenes.find((a) => a.nom === "Lait");
await t("21. Légèreté hors limites", "PATCH", "/api/profile/preferences", { cookie: C, attendu: 400, corps: { niveauLegerete: 9 } });
await t("22. Allergène inconnu", "PATCH", "/api/profile/preferences", { cookie: C, attendu: 400, corps: { allergenes: [999999] } });
await t("23. Enregistrer son profil", "PATCH", "/api/profile/preferences", { cookie: C, attendu: 200,
  corps: { typePrefere: "SUCRE", niveauLegerete: 4, tagsFavoris: [" Chocolat ", "fruits"], allergenes: [lait.id] },
  verif: (j) => j.typePrefere === "SUCRE" && j.tagsFavoris.join() === "chocolat,fruits" && j.allergenes[0] === lait.id ? true : "profil non enregistré" });
await t("24. Un champ absent ne change rien", "PATCH", "/api/profile/preferences", { cookie: C, attendu: 200, corps: { niveauLegerete: 2 },
  verif: (j) => j.niveauLegerete === 2 && j.typePrefere === "SUCRE" && j.allergenes.length === 1 ? true : "autres champs modifiés" });
await t("25. Le menu signale les crêpes avec du lait", "GET", "/api/crepes", { cookie: C, attendu: 200,
  verif: (j) => {
    const c = j.find((x) => x.nom === "Crêpe fraise-chantilly");
    return c && c.compatible === false && c.conflits.includes("Lait") ? true : "conflit de lait non signalé";
  } });

titre("Supprimer");
await t("26. CLIENT -> supprimer", "DELETE", `/api/crepes/${cree.id}`, { cookie: C, attendu: 403 });
await t("27. ADMIN -> supprimer", "DELETE", `/api/crepes/${cree.id}`, { cookie: A, attendu: 204 });
await t("28. Elle n'existe plus", "GET", `/api/crepes/${cree.id}`, { cookie: A, attendu: 404 });
void menu;
await fin();