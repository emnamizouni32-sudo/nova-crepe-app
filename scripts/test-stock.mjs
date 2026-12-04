// Teste l'API des ingrédients et du stock. Lancer le serveur (npm run dev), puis : node scripts/test-stock.mjs
try { process.loadEnvFile(".env"); } catch {}
import pkg from "@prisma/client";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const prisma = new pkg.PrismaClient();
let echecs = 0;

async function inscrire(prefixe) {
  const email = `${prefixe}${Date.now()}@test.com`;
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nom: prefixe, email, password: "motdepasse123" }),
  });
  const cookie = (res.headers.getSetCookie?.() ?? []).find((c) => c.startsWith("session=")).split(";")[0];
  return { email, cookie };
}

// Appelle l'API et vérifie le code de statut (et, si besoin, le contenu)
async function t(nom, methode, chemin, { cookie, corps, attendu, verif }) {
  const res = await fetch(BASE + chemin, {
    method: methode,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const texte = await res.text();
  let json = null;
  try { json = JSON.parse(texte); } catch {}
  let ok = res.status === attendu;
  let detail = "";
  if (ok && verif) {
    const r = verif(json);
    if (r !== true) { ok = false; detail = String(r); }
  }
  if (!ok) { echecs++; detail += ` | réponse : ${texte.slice(0, 160)}`; }
  console.log(`${ok ? "OK  " : "ECHEC"} ${nom} : attendu ${attendu}, obtenu ${res.status} ${detail}`);
  return json;
}

const client = await inscrire("client");
const admin = await inscrire("admin");
await prisma.user.update({ where: { email: admin.email }, data: { role: "ADMIN" } });
const C = client.cookie;
const A = admin.cookie;

console.log("--- Accès ---");
await t("1. Sans session -> liste", "GET", "/api/ingredients", { attendu: 401 });
await t("2. CLIENT -> liste (sans stock)", "GET", "/api/ingredients", { cookie: C, attendu: 200,
  verif: (j) => j.length > 0 && !j.some((i) => "quantiteStock" in i) ? true : "liste vide ou stock visible" });
await t("3. ADMIN -> liste (avec stock)", "GET", "/api/ingredients", { cookie: A, attendu: 200,
  verif: (j) => j.length > 0 && j.every((i) => "quantiteStock" in i && "enAlerte" in i) ? true : "stock absent" });
await t("4. CLIENT -> créer un ingrédient", "POST", "/api/ingredients", { cookie: C, attendu: 403,
  corps: { nom: "Pirate", categorie: "fruit", prix: 1 } });

console.log("--- Ajouter ---");
const allergenes = await t("5. Liste des allergènes", "GET", "/api/allergens", { cookie: C, attendu: 200,
  verif: (j) => j.length > 0 ? true : "aucun allergène : lance npx prisma db seed" });
const nom = `Test-${Date.now()}`;
await t("6. Prix négatif refusé", "POST", "/api/ingredients", { cookie: A, attendu: 400,
  corps: { nom, categorie: "fruit", prix: -1 } });
await t("7. Allergène inconnu refusé", "POST", "/api/ingredients", { cookie: A, attendu: 400,
  corps: { nom, categorie: "fruit", prix: 1, allergenes: [999999] } });
const cree = await t("8. ADMIN -> créer (stock 3, seuil 5)", "POST", "/api/ingredients", { cookie: A, attendu: 201,
  corps: { nom, categorie: "fruit", type: "SUCRE", tags: ["Test", "fruits"], legerete: 4, prix: 1.5,
    quantiteStock: 3, seuilAlerte: 5, allergenes: [allergenes[0].id] },
  verif: (j) => j.enAlerte === true && j.allergenes.length === 1 && j.tags.join() === "test,fruits" ? true : "enAlerte, allergènes ou tags incorrects" });
const id = cree.id;
await t("9. Même nom -> doublon", "POST", "/api/ingredients", { cookie: A, attendu: 409, corps: { nom, categorie: "fruit", prix: 1 } });

console.log("--- Alertes ---");
await t("10. ADMIN -> alertes (contient le nouveau)", "GET", "/api/alerts/stock", { cookie: A, attendu: 200,
  verif: (j) => j.some((i) => i.id === id) ? true : "ingrédient en alerte absent" });
await t("11. CLIENT -> alertes", "GET", "/api/alerts/stock", { cookie: C, attendu: 403 });

console.log("--- Modifier ---");
await t("12. Modifier le prix", "PATCH", `/api/ingredients/${id}`, { cookie: A, attendu: 200, corps: { prix: 2.25 },
  verif: (j) => j.prix === 2.25 && j.nom === nom && j.quantiteStock === 3 ? true : "mauvaise modification" });
await t("13. Modifier le stock directement refusé", "PATCH", `/api/ingredients/${id}`, { cookie: A, attendu: 400,
  corps: { quantiteStock: 500 } });
await t("14. Légèreté hors limites", "PATCH", `/api/ingredients/${id}`, { cookie: A, attendu: 400, corps: { legerete: 9 } });
await t("15. Ingrédient inexistant", "PATCH", "/api/ingredients/999999", { cookie: A, attendu: 404, corps: { prix: 1 } });

console.log("--- Stock ---");
await t("16. Réapprovisionner de 20", "POST", `/api/ingredients/${id}/restock`, { cookie: A, attendu: 200,
  corps: { quantite: 20, raison: "Livraison du marché" },
  verif: (j) => j.quantiteStock === 23 && j.enAlerte === false ? true : "stock attendu : 23, plus d'alerte" });
await t("17. Quantité négative refusée", "POST", `/api/ingredients/${id}/restock`, { cookie: A, attendu: 400, corps: { quantite: -5 } });
await t("18. CLIENT -> réapprovisionner", "POST", `/api/ingredients/${id}/restock`, { cookie: C, attendu: 403, corps: { quantite: 5 } });
await t("19. Historique (2 mouvements)", "GET", `/api/ingredients/${id}/movements`, { cookie: A, attendu: 200,
  verif: (j) => j.length === 2 && j[0].quantite === 20 && j[1].raison === "Stock initial" ? true : "historique incorrect" });

console.log("--- Visibilité pour le client ---");
await t("20. Indisponible -> disparaît pour le client", "PATCH", `/api/ingredients/${id}`, { cookie: A, attendu: 200, corps: { disponible: false } });
await t("21. CLIENT ne le voit plus dans la liste", "GET", "/api/ingredients", { cookie: C, attendu: 200,
  verif: (j) => !j.some((i) => i.id === id) ? true : "le client voit un ingrédient indisponible" });
await t("22. CLIENT -> détail d'un indisponible", "GET", `/api/ingredients/${id}`, { cookie: C, attendu: 404 });
await t("23. ADMIN le voit toujours", "GET", `/api/ingredients/${id}`, { cookie: A, attendu: 200 });

console.log("--- Supprimer ---");
const liste = await t("24. Liste admin", "GET", "/api/ingredients", { cookie: A, attendu: 200 });
const utilise = liste.find((i) => i.nom === "Pâte à crêpe");
if (utilise) {
  await t("25. Supprimer un ingrédient utilisé dans une crêpe", "DELETE", `/api/ingredients/${utilise.id}`, { cookie: A, attendu: 409 });
} else {
  console.log("---- 25. ignoré (lance npx prisma db seed pour avoir « Pâte à crêpe »)");
}
await t("26. CLIENT -> supprimer", "DELETE", `/api/ingredients/${id}`, { cookie: C, attendu: 403 });
await t("27. ADMIN -> supprimer le test", "DELETE", `/api/ingredients/${id}`, { cookie: A, attendu: 204 });
await t("28. Il n'existe plus", "GET", `/api/ingredients/${id}`, { cookie: A, attendu: 404 });

console.log(echecs === 0 ? "\nTous les tests passent." : `\n${echecs} test(s) en échec.`);
await prisma.$disconnect();
process.exit(echecs === 0 ? 0 : 1);