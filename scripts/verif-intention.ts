// Vérifie que le calcul en TypeScript donne les MÊMES probabilités que scikit-learn (Python).
// Lancer : npx tsx scripts/verif-intention.ts
import { readFileSync } from "node:fs";
import { predire } from "../src/lib/ml/intention";

const reference = JSON.parse(readFileSync("ml/resultats/verification.json", "utf-8")) as {
  phrase: string;
  type: Record<string, number>;
  legerete: Record<string, number>;
}[];

let ecartMax = 0;
for (const r of reference) {
  for (const nom of ["type", "legerete"] as const) {
    const ts = predire(nom, r.phrase).probabilites;
    for (const [classe, p] of Object.entries(r[nom])) ecartMax = Math.max(ecartMax, Math.abs(ts[classe] - p));
  }
}
console.log(`Écart maximum avec scikit-learn sur ${reference.length} phrases : ${ecartMax.toExponential(2)}`);
if (ecartMax > 1e-9) {
  console.log("ECHEC : les deux calculs ne donnent pas le même résultat.");
  process.exit(1);
}
console.log("OK : TypeScript et scikit-learn donnent les mêmes probabilités.");