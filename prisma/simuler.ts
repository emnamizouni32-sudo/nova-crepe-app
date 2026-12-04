// Simule des clients et des commandes réalistes pour avoir des statistiques et nourrir le machine learning.
// Lancer : npx tsx prisma/simuler.ts          (ajoute environ 60 jours de commandes)
//          npx tsx prisma/simuler.ts --reset  (efface la simulation, puis la refait)
// Les données simulées sont repérables : clients @demo.nova, mouvements « Simulation : ... ».
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Générateur aléatoire reproductible : les mêmes données à chaque simulation
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const alea = mulberry32(2026);
const choisir = <T,>(liste: T[]): T => liste[Math.floor(alea() * liste.length)];
const arrondir = (n: number) => Math.round(n * 100) / 100;

const PRENOMS = ["Amira", "Youssef", "Sana", "Karim", "Nour", "Mehdi", "Ines", "Omar", "Salma", "Rami", "Lina", "Ali"];
const JOURS = 60;

async function main() {
  if (process.argv.includes("--reset")) {
    await prisma.order.deleteMany({ where: { user: { email: { endsWith: "@demo.nova" } } } });
    await prisma.stockMovement.deleteMany({ where: { raison: { startsWith: "Simulation" } } });
    console.log("Simulation précédente effacée.");
  }
  const dejaFait = await prisma.order.count({ where: { user: { email: { endsWith: "@demo.nova" } } } });
  if (dejaFait > 0) {
    console.log(`La simulation existe déjà (${dejaFait} commandes). Utilise --reset pour la refaire.`);
    return;
  }

  const crepes = await prisma.crepe.findMany({
    where: { disponible: true },
    include: { ingredients: { include: { ingredient: true } } },
    orderBy: { id: "asc" },
  });
  const ingredients = await prisma.ingredient.findMany();
  if (crepes.length === 0 || ingredients.length === 0) {
    throw new Error("Le menu est vide : lance d'abord npx prisma db seed");
  }

  // Clients de démonstration (mot de passe : Demo1234!)
  const motDePasse = await bcrypt.hash("Demo1234!", 10);
  const clients = [];
  for (const nom of PRENOMS) {
    clients.push(
      await prisma.user.upsert({
        where: { email: `${nom.toLowerCase()}@demo.nova` },
        update: {},
        create: { nom, email: `${nom.toLowerCase()}@demo.nova`, motDePasse, role: "CLIENT", preference: { create: {} } },
      })
    );
  }

  // Les premières crêpes du menu sont plus populaires
  const poids = crepes.map((_, i) => Math.max(1, crepes.length - i));
  const sommePoids = poids.reduce((s, p) => s + p, 0);
  const crepePopulaire = () => {
    let r = alea() * sommePoids;
    for (let i = 0; i < crepes.length; i++) { r -= poids[i]; if (r <= 0) return crepes[i]; }
    return crepes[0];
  };

  const bases = ingredients.filter((i) => i.categorie === "base");
  const garnitures = ingredients.filter((i) => ["garniture", "fruit", "légume"].includes(i.categorie));
  const supplements = ingredients.filter((i) => i.categorie === "supplément");

  // Consommation de chaque ingrédient par semaine (pour les réapprovisionnements simulés)
  const consoParSemaine = new Map<string, number>();
  const mouvements: { ingredientId: number; quantite: number; raison: string; date: Date }[] = [];
  const maintenant = new Date();
  let nbCommandes = 0;

  for (let j = JOURS; j >= 0; j--) {
    const jour = new Date(maintenant.getTime() - j * 24 * 3600 * 1000);
    const weekend = jour.getDay() === 0 || jour.getDay() === 6;
    // Activité qui progresse peu à peu, plus forte le week-end
    const nb = Math.max(1, Math.round(3 + 0.07 * (JOURS - j) + (weekend ? 3 : 0) + (alea() * 4 - 2)));

    for (let n = 0; n < nb; n++) {
      const date = new Date(jour);
      date.setHours(11 + Math.floor(alea() * 10), Math.floor(alea() * 60), 0, 0);
      if (date > maintenant) date.setTime(maintenant.getTime() - Math.floor(alea() * 3600 * 1000));

      type Ligne = { crepeId: number | null; quantite: number; prixUnitaire: number; composition: { id: number; quantite: number }[] };
      const lignes: Ligne[] = [];
      const nbLignes = alea() < 0.65 ? 1 : alea() < 0.8 ? 2 : 3;
      for (let k = 0; k < nbLignes; k++) {
        const quantite = alea() < 0.85 ? 1 : 2;
        if (alea() < 0.72) {
          const c = crepePopulaire();
          lignes.push({ crepeId: c.id, quantite, prixUnitaire: c.prix, composition: c.ingredients.map((l) => ({ id: l.ingredientId, quantite: l.quantite })) });
        } else {
          // Crêpe personnalisée : une base, 1 ou 2 garnitures cohérentes, parfois un supplément
          const sucre = alea() < 0.55;
          const compatibles = garnitures.filter((g) => g.type === (sucre ? "SUCRE" : "SALE") || g.type === "NEUTRE");
          const choix = new Set([choisir(compatibles)]);
          if (alea() < 0.5) choix.add(choisir(compatibles));
          const extra = sucre && supplements.length > 0 && alea() < 0.3 ? [choisir(supplements)] : [];
          const composition = [choisir(bases), ...choix, ...extra];
          lignes.push({
            crepeId: null, quantite,
            prixUnitaire: arrondir(composition.reduce((s, i) => s + i.prix, 0)),
            composition: composition.map((i) => ({ id: i.id, quantite: 1 })),
          });
        }
      }

      const total = arrondir(lignes.reduce((s, l) => s + l.prixUnitaire * l.quantite, 0));
      const ageHeures = (maintenant.getTime() - date.getTime()) / 3600000;
      const statut = ageHeures > 24 ? "TERMINEE" : choisir(["RECUE", "EN_PREPARATION", "PRETE", "TERMINEE"]);
      const order = await prisma.order.create({
        data: {
          userId: choisir(clients).id,
          statut,
          mode: alea() < 0.6 ? "SUR_PLACE" : "A_EMPORTER",
          total,
          dateCreation: date,
          dateMiseAJour: date,
          items: {
            create: lignes.map((l) => ({
              crepeId: l.crepeId,
              quantite: l.quantite,
              prixUnitaire: l.prixUnitaire,
              ...(l.crepeId === null ? { ingredients: { create: l.composition.map((c) => ({ ingredientId: c.id, quantite: c.quantite })) } } : {}),
            })),
          },
        },
      });
      nbCommandes++;

      // Une sortie de stock par ingrédient, à la date de la commande
      const besoins = new Map<number, number>();
      for (const l of lignes) for (const c of l.composition) besoins.set(c.id, (besoins.get(c.id) ?? 0) + l.quantite * c.quantite);
      const semaine = Math.floor((JOURS - j) / 7);
      for (const [id, q] of besoins) {
        mouvements.push({ ingredientId: id, quantite: -q, raison: `Simulation : commande n°${order.id}`, date });
        const cle = `${id}-${semaine}`;
        consoParSemaine.set(cle, (consoParSemaine.get(cle) ?? 0) + q);
      }
    }
  }

  // Réapprovisionnements simulés : chaque semaine, on remet ce qui a été consommé (le stock actuel ne change pas)
  for (const [cle, q] of consoParSemaine) {
    const [id, semaine] = cle.split("-").map(Number);
    const date = new Date(maintenant.getTime() - Math.max(0, JOURS - semaine * 7 - 6) * 24 * 3600 * 1000);
    mouvements.push({ ingredientId: id, quantite: q, raison: "Simulation : réapprovisionnement", date });
  }
  await prisma.stockMovement.createMany({ data: mouvements });

  console.log(`${nbCommandes} commandes simulées sur ${JOURS} jours, ${clients.length} clients (mot de passe Demo1234!).`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());