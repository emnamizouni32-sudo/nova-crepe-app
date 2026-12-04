// Change le mot de passe d'un compte : node scripts/changer-mdp.mjs
try { process.loadEnvFile(".env"); } catch {}
import readline from "node:readline/promises";
import bcrypt from "bcryptjs";
import pkg from "@prisma/client";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const email = (await rl.question("Email du compte : ")).trim().toLowerCase();
const mdp = await rl.question("Nouveau mot de passe (8 caractères minimum) : ");
rl.close();

if (mdp.length < 8) {
  console.error("Mot de passe trop court : 8 caractères minimum.");
  process.exit(1);
}

const prisma = new pkg.PrismaClient();
const user = await prisma.user
  .update({ where: { email }, data: { motDePasse: await bcrypt.hash(mdp, 10) } })
  .catch(() => null);
console.log(user ? "Mot de passe changé." : "Aucun compte avec cet email.");
await prisma.$disconnect();