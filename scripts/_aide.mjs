// Petit outil commun aux scripts de test (ne pas lancer directement)
try { process.loadEnvFile(".env"); } catch {}
import pkg from "@prisma/client";

export const BASE = process.env.BASE_URL ?? "http://localhost:3000";
export const prisma = new pkg.PrismaClient();
let echecs = 0;

export async function inscrire(prefixe) {
  const email = `${prefixe}${Date.now()}${Math.floor(Math.random() * 1000)}@test.com`;
  const res = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nom: prefixe, email, password: "motdepasse123" }),
  });
  const cookie = (res.headers.getSetCookie?.() ?? []).find((c) => c.startsWith("session=")).split(";")[0];
  return { email, cookie };
}

export async function creerAdmin(prefixe = "admin") {
  const a = await inscrire(prefixe);
  await prisma.user.update({ where: { email: a.email }, data: { role: "ADMIN" } });
  return a;
}

export function titre(texte) {
  console.log(`--- ${texte} ---`);
}

// Appelle l'API, vérifie le code de statut (et le contenu si "verif" est fourni), renvoie le JSON
export async function t(nom, methode, chemin, { cookie, corps, attendu, verif } = {}) {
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
    let r;
    try { r = verif(json); } catch (e) { r = `erreur de vérification : ${e.message}`; }
    if (r !== true) { ok = false; detail = String(r); }
  }
  if (!ok) { echecs++; detail += ` | réponse : ${texte.slice(0, 200)}`; }
  console.log(`${ok ? "OK  " : "ECHEC"} ${nom} : attendu ${attendu}, obtenu ${res.status} ${detail}`);
  return json;
}

export async function fin() {
  console.log(echecs === 0 ? "\nTous les tests passent." : `\n${echecs} test(s) en échec.`);
  await prisma.$disconnect();
  process.exit(echecs === 0 ? 0 : 1);
}