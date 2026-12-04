// Teste l'API d'authentification. Lancer le serveur (npm run dev), puis : node scripts/test-auth.mjs
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const email = `alice${Date.now()}@test.com`;
const mdp = "motdepasse123";
let cookie = "";
let echecs = 0;

async function appel(nom, methode, chemin, corps, statutAttendu, verif) {
  const res = await fetch(BASE + chemin, {
    method: methode,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const texte = await res.text();
  const setCookie = (res.headers.getSetCookie?.() ?? []).find((c) => c.startsWith("session="));
  if (setCookie) cookie = setCookie.split(";")[0] === "session=" ? "" : setCookie.split(";")[0];
  let ok = res.status === statutAttendu;
  let detail = "";
  if (ok && verif) {
    const r = verif({ texte, setCookie });
    if (r !== true) { ok = false; detail = r; }
  }
  if (!ok) echecs++;
  console.log(`${ok ? "OK  " : "ECHEC"} ${nom} : attendu ${statutAttendu}, obtenu ${res.status} ${detail}`);
  if (!ok) console.log("      réponse :", texte.slice(0, 200));
}

const valide = { nom: "Alice", email, password: mdp };

await appel("1. Inscription valide", "POST", "/api/auth/register", valide, 201, ({ texte, setCookie }) =>
  /httponly/i.test(setCookie ?? "") && JSON.parse(texte).role === "CLIENT" && !texte.includes("motDePasse")
    ? true : "cookie HttpOnly, rôle CLIENT ou absence du mot de passe non vérifiés");
await appel("2. Utilisateur courant (avec cookie)", "GET", "/api/auth/me", null, 200, ({ texte }) =>
  !/password|motDePasse/i.test(texte) && JSON.parse(texte).email === email ? true : "le mot de passe est exposé ou mauvais email");
await appel("3. Double inscription", "POST", "/api/auth/register", valide, 409);
await appel("4. Mot de passe trop court", "POST", "/api/auth/register", { ...valide, email: "x" + email, password: "12345" }, 400);
await appel("5. Rôle ADMIN demandé à l'inscription", "POST", "/api/auth/register", { ...valide, email: "y" + email, role: "ADMIN" }, 201, ({ texte }) =>
  JSON.parse(texte).role === "CLIENT" ? true : "le rôle envoyé par le client a été accepté !");
await appel("6. Déconnexion", "POST", "/api/auth/logout", null, 200);
await appel("7. Utilisateur courant sans cookie", "GET", "/api/auth/me", null, 401);
await appel("8. Mauvais mot de passe", "POST", "/api/auth/login", { email, password: "faux" }, 401, ({ texte }) =>
  JSON.parse(texte).error === "Identifiants invalides" ? true : "message différent");
await appel("9. Email inconnu (même message)", "POST", "/api/auth/login", { email: "inconnu@test.com", password: mdp }, 401, ({ texte }) =>
  JSON.parse(texte).error === "Identifiants invalides" ? true : "message différent");
await appel("10. Connexion valide", "POST", "/api/auth/login", { email, password: mdp }, 200);
await appel("11. Utilisateur courant après connexion", "GET", "/api/auth/me", null, 200);

console.log(echecs === 0 ? "\nTous les tests passent." : `\n${echecs} test(s) en échec.`);
process.exit(echecs === 0 ? 0 : 1);