// Teste les pages (accès, redirections, contenu). Serveur lancé (npm run dev), puis : node scripts/test-pages.mjs
import { BASE, creerAdmin, inscrire, titre, fin, t } from "./_aide.mjs";

let echecs = 0;
async function p(nom, chemin, { cookie, attendu = 200, contient, lieu }) {
  const res = await fetch(BASE + chemin, { redirect: "manual", headers: cookie ? { Cookie: cookie } : {} });
  const texte = await res.text();
  let ok = res.status === attendu;
  let detail = "";
  if (ok && lieu && !(res.headers.get("location") ?? "").endsWith(lieu)) { ok = false; detail = `redirigé vers ${res.headers.get("location")}`; }
  if (ok && contient && !texte.includes(contient)) { ok = false; detail = `texte « ${contient} » absent`; }
  if (ok && /motDePasse|\$2[aby]\$/.test(texte)) { ok = false; detail = "un mot de passe apparaît dans la page"; }
  if (!ok) echecs++;
  console.log(`${ok ? "OK  " : "ECHEC"} ${nom} : attendu ${attendu}, obtenu ${res.status} ${detail}`);
}

const A = (await creerAdmin()).cookie;
const C = (await inscrire("client")).cookie;

titre("Pages publiques");
await p("1. Accueil", "/", { contient: "La crêpe qui vous ressemble" });
await p("2. Connexion", "/login", { contient: "Connexion" });
await p("3. Inscription", "/register", { contient: "Créer un compte" });

titre("Sans session : tout renvoie vers /login");
for (const chemin of ["/dashboard", "/menu", "/composer", "/panier", "/commandes", "/commandes/1", "/profil", "/admin", "/admin/commandes", "/admin/stock", "/admin/menu"]) {
  await p(`4. ${chemin}`, chemin, { attendu: 307, lieu: "/login" });
}

titre("Client");
await p("5. /dashboard", "/dashboard", { cookie: C, contient: "Bonjour" });
await p("6. /menu", "/menu", { cookie: C, contient: "Le menu" });
await p("7. /composer", "/composer", { cookie: C, contient: "Composer ma crêpe" });
await p("8. /panier", "/panier", { cookie: C, contient: "Mon panier" });
await p("9. /commandes", "/commandes", { cookie: C, contient: "Mes commandes" });
await p("10. /profil", "/profil", { cookie: C, contient: "Mon profil alimentaire" });
await p("11. Identifiant de commande absurde", "/commandes/abc", { cookie: C, attendu: 404 });
for (const chemin of ["/admin", "/admin/commandes", "/admin/stock", "/admin/menu"]) {
  await p(`12. Client -> ${chemin}`, chemin, { cookie: C, attendu: 307, lieu: "/dashboard" });
}
const menu = await t("   (menu)", "GET", "/api/crepes", { cookie: C, attendu: 200 });
const commande = await t("   (commande)", "POST", "/api/orders", { cookie: C, attendu: 201, corps: { items: [{ crepeId: menu[0].id, quantite: 1 }] } });
await p("13. Suivi de sa commande", `/commandes/${commande.id}`, { cookie: C, contient: "Suivi de ma commande" });

titre("Administrateur");
await p("14. /admin", "/admin", { cookie: A, contient: "Tableau de bord" });
await p("15. /admin : partie machine learning", "/admin", { cookie: A, contient: "machine learning" });
await p("16. /admin/commandes", "/admin/commandes", { cookie: A, contient: "Commandes" });
await p("17. /admin/stock", "/admin/stock", { cookie: A, contient: "Stock" });
await p("18. /admin/menu", "/admin/menu", { cookie: A, contient: "Menu des crêpes" });
for (const chemin of ["/dashboard", "/menu", "/composer", "/panier", "/commandes", "/profil"]) {
  await p(`19. Admin -> ${chemin}`, chemin, { cookie: A, attendu: 307, lieu: "/admin" });
}
await p("20. Connecté -> /login", "/login", { cookie: C, attendu: 307, lieu: "/dashboard" });

if (echecs > 0) await t("   (marqueur d'échec)", "GET", "/api/crepes", { cookie: C, attendu: 999 });
await fin();