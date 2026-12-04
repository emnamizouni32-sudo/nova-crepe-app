// Teste les commandes, le stock et les statuts. Serveur lancé (npm run dev), puis : node scripts/test-orders.mjs
import { inscrire, creerAdmin, t, titre, fin } from "./_aide.mjs";

const A = (await creerAdmin()).cookie;
const C = (await inscrire("client")).cookie;
const C2 = (await inscrire("client")).cookie;

const stockDe = async (nom) => (await t(`   (stock de ${nom})`, "GET", "/api/ingredients", { cookie: A, attendu: 200 })).find((i) => i.nom === nom).quantiteStock;
const menu = await t("0. Menu", "GET", "/api/crepes", { cookie: C, attendu: 200 });
const crepeSucre = menu.find((c) => c.nom === "Crêpe sucre");
const crepeChantilly = menu.find((c) => c.nom === "Crêpe fraise-chantilly");
const ingredients = await t("0. Ingrédients", "GET", "/api/ingredients", { cookie: A, attendu: 200 });
const id = (nom) => ingredients.find((i) => i.nom === nom).id;

titre("Accès et validation");
await t("1. Sans session", "POST", "/api/orders", { attendu: 401, corps: { items: [{ crepeId: crepeSucre.id, quantite: 1 }] } });
await t("2. ADMIN -> commander", "POST", "/api/orders", { cookie: A, attendu: 403, corps: { items: [{ crepeId: crepeSucre.id, quantite: 1 }] } });
await t("3. Panier vide", "POST", "/api/orders", { cookie: C, attendu: 400, corps: { items: [] } });
await t("4. Quantité 0", "POST", "/api/orders", { cookie: C, attendu: 400, corps: { items: [{ crepeId: crepeSucre.id, quantite: 0 }] } });
await t("5. Crêpe du menu ET ingrédients", "POST", "/api/orders", { cookie: C, attendu: 400,
  corps: { items: [{ crepeId: crepeSucre.id, ingredients: [{ ingredientId: id("Sucre") }], quantite: 1 }] } });
await t("6. Crêpe inconnue", "POST", "/api/orders", { cookie: C, attendu: 400, corps: { items: [{ crepeId: 999999, quantite: 1 }] } });

titre("Commande d'une crêpe du menu");
const pateAvant = await stockDe("Pâte à crêpe");
const sucreAvant = await stockDe("Sucre");
const cmd = await t("7. 2 crêpes sucre, à emporter", "POST", "/api/orders", { cookie: C, attendu: 201,
  corps: { mode: "A_EMPORTER", items: [{ crepeId: crepeSucre.id, quantite: 2 }] },
  verif: (j) => j.statut === "RECUE" && j.mode === "A_EMPORTER" && j.total === crepeSucre.prix * 2 && j.items[0].nom === "Crêpe sucre"
    ? true : `statut, mode ou total incorrect : ${j.total}` });
await t("8. Stock de la pâte diminué de 2", "GET", "/api/ingredients", { cookie: A, attendu: 200,
  verif: (j) => j.find((i) => i.nom === "Pâte à crêpe").quantiteStock === pateAvant - 2
    && j.find((i) => i.nom === "Sucre").quantiteStock === sucreAvant - 2 ? true : "stock non diminué" });
await t("9. L'historique du stock garde la trace", "GET", `/api/ingredients/${id("Sucre")}/movements`, { cookie: A, attendu: 200,
  verif: (j) => j[0].quantite === -2 && j[0].raison === `Commande n°${cmd.id}` ? true : `dernier mouvement : ${JSON.stringify(j[0])}` });

titre("Crêpe personnalisée");
await t("10. Sans base", "POST", "/api/orders", { cookie: C, attendu: 400, corps: { items: [{ ingredients: [{ ingredientId: id("Sucre") }], quantite: 1 }] } });
await t("11. Deux bases", "POST", "/api/orders", { cookie: C, attendu: 400,
  corps: { items: [{ ingredients: [{ ingredientId: id("Pâte à crêpe") }, { ingredientId: id("Pâte sans lait") }], quantite: 1 }] } });
await t("12. Base + chocolat + banane (prix recalculé par le serveur)", "POST", "/api/orders", { cookie: C, attendu: 201,
  corps: { items: [{ ingredients: [{ ingredientId: id("Pâte à crêpe") }, { ingredientId: id("Chocolat noir") }, { ingredientId: id("Banane") }], quantite: 1 }] },
  verif: (j) => j.items[0].personnalisee === true && j.items[0].ingredients.length === 3 && Math.abs(j.total - 3.3) < 0.001
    ? true : `total ${j.total}, personnalisée ${j.items[0].personnalisee}` });

titre("Allergènes vérifiés par le serveur");
const allergenes = await t("13. Allergènes", "GET", "/api/allergens", { cookie: C2, attendu: 200 });
await t("14. Profil : allergique au lait", "PATCH", "/api/profile/preferences", { cookie: C2, attendu: 200, corps: { allergenes: [allergenes.find((a) => a.nom === "Lait").id] } });
const chantillyAvant = await stockDe("Chantilly");
await t("15. Crêpe avec du lait refusée", "POST", "/api/orders", { cookie: C2, attendu: 409,
  corps: { items: [{ crepeId: crepeChantilly.id, quantite: 1 }] },
  verif: (j) => j.error.includes("Lait") ? true : j.error });
await t("16. Personnalisée avec du lait refusée", "POST", "/api/orders", { cookie: C2, attendu: 409,
  corps: { items: [{ ingredients: [{ ingredientId: id("Pâte sans lait") }, { ingredientId: id("Chantilly") }], quantite: 1 }] } });
await t("17. Le stock n'a pas bougé", "GET", "/api/ingredients", { cookie: A, attendu: 200,
  verif: (j) => j.find((i) => i.nom === "Chantilly").quantiteStock === chantillyAvant ? true : "le stock a changé malgré le refus" });
await t("18. Sans lait : acceptée", "POST", "/api/orders", { cookie: C2, attendu: 201,
  corps: { items: [{ ingredients: [{ ingredientId: id("Pâte sans lait") }, { ingredientId: id("Chocolat noir") }], quantite: 1 }] } });

titre("Stock insuffisant et commandes simultanées");
const rare = await t("19. Ingrédient rare (stock 1)", "POST", "/api/ingredients", { cookie: A, attendu: 201,
  corps: { nom: `Rare-${Date.now()}`, categorie: "garniture", type: "SUCRE", prix: 1, quantiteStock: 1, seuilAlerte: 0 } });
const lignePate = { ingredientId: id("Pâte sans lait") };
await t("20. Besoin de 2, stock de 1", "POST", "/api/orders", { cookie: C, attendu: 409,
  corps: { items: [{ ingredients: [lignePate, { ingredientId: rare.id }], quantite: 2 }] },
  verif: (j) => j.error.includes("Stock insuffisant") ? true : j.error });
const pateSansLaitAvant = await stockDe("Pâte sans lait");
const commande1 = { items: [{ ingredients: [lignePate, { ingredientId: rare.id }], quantite: 1 }] };
const [r1, r2] = await Promise.all([
  fetch(`${process.env.BASE_URL ?? "http://localhost:3000"}/api/orders`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: C }, body: JSON.stringify(commande1) }),
  fetch(`${process.env.BASE_URL ?? "http://localhost:3000"}/api/orders`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: C2 }, body: JSON.stringify(commande1) }),
]);
const statuts = [r1.status, r2.status].sort();
console.log(`${statuts.join() === "201,409" ? "OK  " : "ECHEC"} 21. Deux commandes en même temps sur la dernière unité : ${statuts.join(" et ")} (attendu 201 et 409)`);
if (statuts.join() !== "201,409") { await t("   (marqueur d'échec)", "GET", "/api/ingredients", { cookie: A, attendu: 999 }); }
await t("22. Stock jamais négatif, une seule pâte consommée", "GET", "/api/ingredients", { cookie: A, attendu: 200,
  verif: (j) => j.find((i) => i.id === rare.id).quantiteStock === 0 && j.find((i) => i.nom === "Pâte sans lait").quantiteStock === pateSansLaitAvant - 1
    ? true : "stock incohérent après les deux commandes" });

titre("Lecture des commandes");
const mesCommandes = await t("23. CLIENT -> ses commandes", "GET", "/api/orders", { cookie: C, attendu: 200,
  verif: (j) => j.length >= 2 && j.every((c) => c.client.nom === "client") ? true : "commandes manquantes" });
await t("24. ADMIN -> toutes les commandes", "GET", "/api/orders", { cookie: A, attendu: 200,
  verif: (j) => j.length >= mesCommandes.length ? true : "l'admin ne voit pas tout" });
await t("25. CLIENT -> sa commande", "GET", `/api/orders/${cmd.id}`, { cookie: C, attendu: 200 });
await t("26. Un autre client -> 404", "GET", `/api/orders/${cmd.id}`, { cookie: C2, attendu: 404 });
await t("27. Commande inexistante", "GET", "/api/orders/999999", { cookie: A, attendu: 404 });

titre("Statuts (admin)");
await t("28. CLIENT -> changer le statut", "PATCH", `/api/orders/${cmd.id}/status`, { cookie: C, attendu: 403, corps: { statut: "EN_PREPARATION" } });
await t("29. Saut d'étape refusé", "PATCH", `/api/orders/${cmd.id}/status`, { cookie: A, attendu: 409, corps: { statut: "PRETE" } });
await t("30. Statut inconnu", "PATCH", `/api/orders/${cmd.id}/status`, { cookie: A, attendu: 400, corps: { statut: "VOLEE" } });
await t("31. Reçue -> en préparation", "PATCH", `/api/orders/${cmd.id}/status`, { cookie: A, attendu: 200, corps: { statut: "EN_PREPARATION" },
  verif: (j) => j.statut === "EN_PREPARATION" ? true : j.statut });
await t("32. Même statut deux fois refusé", "PATCH", `/api/orders/${cmd.id}/status`, { cookie: A, attendu: 409, corps: { statut: "EN_PREPARATION" } });
await t("33. -> prête", "PATCH", `/api/orders/${cmd.id}/status`, { cookie: A, attendu: 200, corps: { statut: "PRETE" } });
await t("34. -> terminée", "PATCH", `/api/orders/${cmd.id}/status`, { cookie: A, attendu: 200, corps: { statut: "TERMINEE" } });
await t("35. Après terminée : plus rien", "PATCH", `/api/orders/${cmd.id}/status`, { cookie: A, attendu: 409, corps: { statut: "RECUE" } });
await t("36. Le client voit le statut final", "GET", `/api/orders/${cmd.id}`, { cookie: C, attendu: 200, verif: (j) => j.statut === "TERMINEE" ? true : j.statut });

titre("Statistiques");
await t("37. CLIENT -> statistiques", "GET", "/api/stats", { cookie: C, attendu: 403 });
await t("38. ADMIN -> statistiques", "GET", "/api/stats", { cookie: A, attendu: 200,
  verif: (j) => {
    const somme = Object.values(j.parStatut).reduce((s, n) => s + n, 0);
    if (somme !== j.totalCommandes) return `somme par statut ${somme} ≠ total ${j.totalCommandes}`;
    if (j.parJour.length !== 7) return "il faut 7 jours";
    if (!j.topCrepes.some((c) => c.nom === "Crêpe sucre")) return "la crêpe sucre devrait être dans le classement";
    if (j.chiffreAffaires <= 0) return "chiffre d'affaires nul";
    return true;
  } });
await fin();