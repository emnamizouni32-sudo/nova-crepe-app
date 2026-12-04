import { z } from "zod";

// ---------- Authentification ----------
export const registerSchema = z.object({
  nom: z.string("Nom requis").trim().min(2, "Nom : 2 caractères minimum"),
  email: z.string("Email requis").trim().toLowerCase().email("Email invalide"),
  password: z.string("Mot de passe requis").min(8, "Mot de passe : 8 caractères minimum"),
});

export const loginSchema = z.object({
  email: z.string("Email requis").trim().toLowerCase().email("Email invalide"),
  password: z.string("Mot de passe requis").min(1, "Mot de passe requis"),
});

// ---------- Ingrédients et stock ----------
const nom = z.string("Nom requis").trim().min(2, "Nom : 2 caractères minimum");
const categorie = z.string("Catégorie requise").trim().min(2, "Catégorie : 2 caractères minimum");
const type = z.enum(["SUCRE", "SALE", "NEUTRE"], { message: "Type : SUCRE, SALE ou NEUTRE" });
const tags = z.array(z.string().trim().toLowerCase().min(1, "Tag vide")).max(20, "20 tags maximum");
const legerete = z.number().int("Légèreté : entier de 1 à 5").min(1, "Légèreté : de 1 à 5").max(5, "Légèreté : de 1 à 5");
const prix = z.number("Prix : nombre attendu").min(0, "Le prix ne peut pas être négatif");
const quantiteStock = z.number("Stock : nombre attendu").min(0, "Le stock ne peut pas être négatif");
const seuilAlerte = z.number("Seuil : nombre attendu").min(0, "Le seuil ne peut pas être négatif");
const allergenes = z.array(z.number().int("Allergène : identifiant entier")); // identifiants

export const ingredientCreateSchema = z.object({
  nom,
  categorie,
  type: type.default("NEUTRE"),
  tags: tags.default([]),
  legerete: legerete.default(3),
  prix,
  quantiteStock: quantiteStock.default(0),
  seuilAlerte: seuilAlerte.default(0),
  disponible: z.boolean().default(true),
  allergenes: allergenes.default([]),
});

// Pour modifier : tous les champs sont facultatifs, et le stock n'en fait PAS partie (voir /restock)
export const ingredientUpdateSchema = z.object({
  nom: nom.optional(),
  categorie: categorie.optional(),
  type: type.optional(),
  tags: tags.optional(),
  legerete: legerete.optional(),
  prix: prix.optional(),
  seuilAlerte: seuilAlerte.optional(),
  disponible: z.boolean().optional(),
  allergenes: allergenes.optional(),
});

export const restockSchema = z.object({
  quantite: z.number("Quantité : nombre attendu").positive("La quantité doit être positive"),
  raison: z.string().trim().min(1, "Raison vide").max(100, "Raison : 100 caractères maximum").default("Réapprovisionnement"),
});

// ---------- Menu (crêpes) ----------
const ligneCrepe = z.object({
  ingredientId: z.number("Ingrédient : identifiant attendu").int("Ingrédient : identifiant entier"),
  quantite: z.number("Quantité : nombre attendu").positive("La quantité doit être positive").default(1),
});
const description = z.string().trim().max(300, "Description : 300 caractères maximum");

export const crepeCreateSchema = z.object({
  nom,
  description: description.default(""),
  prix,
  disponible: z.boolean().default(true),
  ingredients: z.array(ligneCrepe).min(1, "Une crêpe contient au moins un ingrédient").max(20, "20 ingrédients maximum"),
});

export const crepeUpdateSchema = z.object({
  nom: nom.optional(),
  description: description.optional(),
  prix: prix.optional(),
  disponible: z.boolean().optional(),
  ingredients: z.array(ligneCrepe).min(1, "Une crêpe contient au moins un ingrédient").max(20, "20 ingrédients maximum").optional(),
});

// ---------- Profil alimentaire ----------
export const preferenceSchema = z.object({
  typePrefere: type.optional(),
  niveauLegerete: legerete.optional(),
  tagsFavoris: tags.optional(),
  allergenes: allergenes.optional(),
});

// ---------- Commandes ----------
const modeRetrait = z.enum(["SUR_PLACE", "A_EMPORTER"], { message: "Mode : SUR_PLACE ou A_EMPORTER" });

const ligneCommande = z
  .object({
    crepeId: z.number("Crêpe : identifiant attendu").int("Crêpe : identifiant entier").optional(),
    ingredients: z.array(ligneCrepe).max(20, "20 ingrédients maximum").optional(),
    quantite: z
      .number("Quantité : nombre entier attendu")
      .int("Quantité : nombre entier attendu")
      .min(1, "Quantité : 1 minimum")
      .max(10, "Quantité : 10 maximum par ligne"),
  })
  .refine((l) => (l.crepeId !== undefined) !== ((l.ingredients?.length ?? 0) > 0), {
    message: "Chaque ligne : une crêpe du menu OU une liste d'ingrédients",
  });

export const orderCreateSchema = z.object({
  mode: modeRetrait.default("SUR_PLACE"),
  items: z.array(ligneCommande).min(1, "Le panier est vide").max(20, "20 lignes maximum"),
});

export const statutSchema = z.object({
  statut: z.enum(["RECUE", "EN_PREPARATION", "PRETE", "TERMINEE"], { message: "Statut inconnu" }),
});

export const phraseSchema = z.object({
  texte: z.string("Texte requis").trim().min(3, "Décris ton envie en quelques mots").max(300, "300 caractères maximum"),
});