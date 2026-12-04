// Lance TOUS les tests, affiche un résumé, puis nettoie les données de test.
// Le serveur doit tourner (npm run dev). Lancer : node scripts/tester-tout.mjs
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const suites = [
  ["Authentification (inscription, connexion)", "test-auth.mjs"],
  ["Rôles et protection des routes", "test-roles.mjs"],
  ["Ingrédients et stock", "test-stock.mjs"],
  ["Menu et profil alimentaire", "test-menu.mjs"],
  ["Recommandations", "test-reco.mjs"],
  ["Commandes, allergènes, statuts, statistiques", "test-orders.mjs"],
  ["Machine learning (M1, M2, M3)", "test-ml.mjs"],
  ["Pages et redirections", "test-pages.mjs"],
];

let tousOk = true;
const lignes = [];
for (const [nom, fichier] of suites) {
  const r = spawnSync(process.execPath, [join(ici, fichier)], { encoding: "utf8", env: process.env });
  const sortie = (r.stdout ?? "") + (r.stderr ?? "");
  const ok = (sortie.match(/^OK /gm) ?? []).length;
  const ko = (sortie.match(/^ECHEC/gm) ?? []).length;
  const reussi = r.status === 0 && ko === 0 && ok > 0;
  if (!reussi) {
    tousOk = false;
    console.log(`\n--- ${nom} : détails ---\n${sortie.split("\n").filter((l) => /ECHEC|réponse|Error|ECONN/.test(l)).slice(0, 12).join("\n")}`);
  }
  lignes.push(`${reussi ? "✔" : "✘"} ${nom} : ${ok} vérifications réussies${ko ? `, ${ko} en échec` : ""}`);
}

const ml = spawnSync("npx", ["tsx", join(process.cwd(), "scripts", "verif-intention.ts")], { encoding: "utf8", shell: true });
const mlOk = ml.status === 0;
if (!mlOk) tousOk = false;
lignes.push(`${mlOk ? "✔" : "✘"} Le calcul TypeScript du modèle égale scikit-learn (Python)`);

console.log("\n=== Résumé ===");
console.log(lignes.join("\n"));

const net = spawnSync(process.execPath, [join(ici, "nettoyer-tests.mjs")], { encoding: "utf8", env: process.env });
console.log("\n" + (net.stdout ?? "").trim());
console.log(tousOk ? "\nTout est en ordre." : "\nIl y a des échecs : regarde les détails au-dessus.");
process.exit(tousOk ? 0 : 1);