import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const prisma = new PrismaClient();

// Le menu est lu dans prisma/menu.json : c'est CE fichier que tu modifies pour changer le menu.
type Menu = {
  allergenes: string[];
  ingredients: {
    nom: string;
    categorie: string;
    type: "SUCRE" | "SALE" | "NEUTRE";
    tags: string[];
    legerete: number;
    prix: number;
    stock: number;
    seuil: number;
    allergenes: string[];
  }[];
  crepes: { nom: string; description: string; prix: number; ingredients: (string | { nom: string; quantite: number })[] }[];
};
const menu: Menu = JSON.parse(readFileSync(join(process.cwd(), "prisma", "menu.json"), "utf-8"));

async function main() {
  for (const nom of menu.allergenes) {
    await prisma.allergen.upsert({ where: { nom }, update: {}, create: { nom } });
  }

  for (const i of menu.ingredients) {
    const connecter = i.allergenes.map((nom) => ({ nom }));
    const commun = {
      categorie: i.categorie,
      type: i.type,
      tags: JSON.stringify(i.tags),
      legerete: i.legerete,
      prix: i.prix,
      seuilAlerte: i.seuil,
    };
    const existe = await prisma.ingredient.findUnique({ where: { nom: i.nom } });
    if (existe) {
      // Ingrédient déjà là : on met à jour sa fiche, mais on ne touche PAS à son stock
      await prisma.ingredient.update({ where: { nom: i.nom }, data: { ...commun, allergenes: { set: connecter } } });
    } else {
      await prisma.ingredient.create({
        data: {
          nom: i.nom,
          ...commun,
          quantiteStock: i.stock,
          allergenes: { connect: connecter },
          mouvements: { create: { quantite: i.stock, raison: "Stock initial" } },
        },
      });
    }
  }

  for (const c of menu.crepes) {
    const lignes = c.ingredients.map((l) => (typeof l === "string" ? { nom: l, quantite: 1 } : l));
    const ingredientsData = lignes.map((l) => ({ quantite: l.quantite, ingredient: { connect: { nom: l.nom } } }));
    const existe = await prisma.crepe.findUnique({ where: { nom: c.nom } });
    if (existe) {
      await prisma.crepe.update({
        where: { nom: c.nom },
        data: { description: c.description, prix: c.prix, ingredients: { deleteMany: {}, create: ingredientsData } },
      });
    } else {
      await prisma.crepe.create({
        data: { nom: c.nom, description: c.description, prix: c.prix, ingredients: { create: ingredientsData } },
      });
    }
  }

  console.log(
    `${await prisma.allergen.count()} allergènes, ${await prisma.ingredient.count()} ingrédients, ${await prisma.crepe.count()} crêpes.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());