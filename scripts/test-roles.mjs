// Teste les rôles et les protections. Lancer le serveur (npm run dev), puis : node scripts/test-roles.mjs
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

async function tester(nom, chemin, { cookie, entetes = {}, attendu, verif }) {
  const res = await fetch(BASE + chemin, {
    redirect: "manual",
    headers: { ...(cookie ? { Cookie: cookie } : {}), ...entetes },
  });
  const texte = await res.text();
  let ok = res.status === attendu;
  let detail = "";
  if (ok && verif) {
    const r = verif({ res, texte });
    if (r !== true) { ok = false; detail = r; }
  }
  if (!ok) echecs++;
  console.log(`${ok ? "OK  " : "ECHEC"} ${nom} : attendu ${attendu}, obtenu ${res.status} ${detail}`);
}

const client = await inscrire("client");
const admin = await inscrire("admin");
await prisma.user.update({ where: { email: admin.email }, data: { role: "ADMIN" } });

console.log("--- API (requireRole) ---");
await tester("1. Sans session -> API admin", "/api/admin/ping", { attendu: 401 });
await tester("2. Jeton invalide -> API admin", "/api/admin/ping", { cookie: "session=abc.def.ghi", attendu: 401 });
await tester("3. CLIENT -> API admin", "/api/admin/ping", { cookie: client.cookie, attendu: 403 });
await tester("4. CLIENT qui triche (en-tête et cookie role=ADMIN)", "/api/admin/ping", {
  cookie: `${client.cookie}; role=ADMIN`, entetes: { "X-Role": "ADMIN" }, attendu: 403 });
await tester("5. ADMIN -> API admin", "/api/admin/ping", { cookie: admin.cookie, attendu: 200,
  verif: ({ texte }) => JSON.parse(texte).user.role === "ADMIN" && !/motDePasse|password/i.test(texte)
    ? true : "rôle absent ou mot de passe exposé" });

console.log("--- Pages (middleware) ---");
await tester("6. Sans session -> /dashboard", "/dashboard", { attendu: 307,
  verif: ({ res }) => res.headers.get("location")?.endsWith("/login") ? true : "pas de redirection vers /login" });
await tester("7. Sans session -> /admin", "/admin", { attendu: 307,
  verif: ({ res }) => res.headers.get("location")?.endsWith("/login") ? true : "pas de redirection vers /login" });
await tester("8. Connecté -> /dashboard", "/dashboard", { cookie: client.cookie, attendu: 200 });
await tester("9. Connecté -> /login", "/login", { cookie: client.cookie, attendu: 307,
  verif: ({ res }) => res.headers.get("location")?.endsWith("/dashboard") ? true : "pas de redirection vers /dashboard" });

console.log(echecs === 0 ? "\nTous les tests passent." : `\n${echecs} test(s) en échec.`);
await prisma.$disconnect();
process.exit(echecs === 0 ? 0 : 1);