// Crée un compte ADMIN (ou donne le rôle ADMIN à un compte existant) : node scripts/creer-admin.mjs
try { process.loadEnvFile(".env"); } catch {}
import readline from "node:readline/promises";
import bcrypt from "bcryptjs";
import pkg from "@prisma/client";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const nom = (await rl.question("Nom : ")).trim();
const email = (await rl.question("Email : ")).trim().toLowerCase();
const mdp = await rl.question("Mot de passe (8 caractères minimum) : ");
rl.close();

if (nom.length < 2 || !email.includes("@") || mdp.length < 8) {
  console.error("Données invalides : nom 2 caractères minimum, email valide, mot de passe 8 caractères minimum.");
  process.exit(1);
}

const prisma = new pkg.PrismaClient();
const motDePasse = await bcrypt.hash(mdp, 10);
const user = await prisma.user.upsert({
  where: { email },
  update: { role: "ADMIN" },
  create: { nom, email, motDePasse, role: "ADMIN" },
});
console.log(`${user.email} a maintenant le rôle ADMIN.`);
await prisma.$disconnect();