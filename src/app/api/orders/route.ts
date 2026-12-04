import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { orderCreateSchema } from "@/lib/validation";
import { arrondir } from "@/lib/commande";
import { INCLUDE_COMMANDE, formaterCommande } from "@/lib/commande-format";

class ErreurCommande extends Error {
  constructor(message: string, public status: 400 | 409 = 409) {
    super(message);
  }
}

// GET /api/orders (?statut=RECUE)
// CLIENT : ses propres commandes.  ADMIN : toutes les commandes.
export async function GET(req: Request) {
  const auth = await requireRole(["ADMIN", "CLIENT"]);
  if (!auth.ok) return refus(auth.status);
  const estAdmin = auth.user.role === "ADMIN";

  const statut = new URL(req.url).searchParams.get("statut")?.toUpperCase();
  const commandes = await prisma.order.findMany({
    where: { ...(estAdmin ? {} : { userId: auth.user.id }), ...(statut ? { statut } : {}) },
    include: INCLUDE_COMMANDE,
    orderBy: { dateCreation: "desc" },
    take: 100,
  });
  return NextResponse.json(commandes.map(formaterCommande));
}

// POST /api/orders (CLIENT)
// { "mode": "SUR_PLACE", "items": [ { "crepeId": 2, "quantite": 1 },
//                                   { "ingredients": [{ "ingredientId": 1 }, { "ingredientId": 5 }], "quantite": 2 } ] }
// Le serveur recalcule les prix, refuse les allergènes du profil et les ruptures de stock,
// puis enregistre la commande ET diminue le stock dans une seule transaction.
export async function POST(req: Request) {
  const auth = await requireRole(["CLIENT"]);
  if (!auth.ok) return refus(auth.status);

  const body = await req.json().catch(() => null);
  const parsed = orderCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { mode, items } = parsed.data;

  try {
    // ---------- 1. Lire les données nécessaires ----------
    const pref = await prisma.preference.findUnique({
      where: { userId: auth.user.id },
      select: { allergenes: { select: { id: true } } },
    });
    const interdits = new Set((pref?.allergenes ?? []).map((a) => a.id));

    const crepeIds = [...new Set(items.flatMap((i) => (i.crepeId !== undefined ? [i.crepeId] : [])))];
    const ingredientIds = [...new Set(items.flatMap((i) => (i.ingredients ?? []).map((l) => l.ingredientId)))];

    const [crepes, ingredients] = await Promise.all([
      prisma.crepe.findMany({
        where: { id: { in: crepeIds } },
        include: { ingredients: { include: { ingredient: { include: { allergenes: true } } } } },
      }),
      prisma.ingredient.findMany({ where: { id: { in: ingredientIds } }, include: { allergenes: true } }),
    ]);

    // ---------- 2. Construire les lignes ----------
    type Ing = (typeof ingredients)[number];
    type Ligne = {
      quantite: number;
      prixUnitaire: number;
      crepeId: number | null;
      personnalisee: boolean;
      composition: { ingredient: Ing; quantite: number }[];
    };
    const lignes: Ligne[] = [];

    for (const item of items) {
      if (item.crepeId !== undefined) {
        const crepe = crepes.find((c) => c.id === item.crepeId);
        if (!crepe) throw new ErreurCommande("Crêpe inconnue", 400);
        if (!crepe.disponible) throw new ErreurCommande(`« ${crepe.nom} » n'est plus au menu`);
        lignes.push({
          quantite: item.quantite,
          prixUnitaire: crepe.prix,
          crepeId: crepe.id,
          personnalisee: false,
          composition: crepe.ingredients.map((l) => ({ ingredient: l.ingredient, quantite: l.quantite })),
        });
      } else {
        const composition = (item.ingredients ?? []).map((l) => {
          const ingredient = ingredients.find((i) => i.id === l.ingredientId);
          if (!ingredient) throw new ErreurCommande("Ingrédient inconnu", 400);
          return { ingredient, quantite: l.quantite };
        });
        if (new Set(composition.map((c) => c.ingredient.id)).size !== composition.length) {
          throw new ErreurCommande("Ingrédient en double dans une crêpe", 400);
        }
        const nbBases = composition.filter((c) => c.ingredient.categorie === "base").length;
        if (nbBases !== 1) throw new ErreurCommande("Une crêpe personnalisée contient exactement une base", 400);
        lignes.push({
          quantite: item.quantite,
          prixUnitaire: arrondir(composition.reduce((s, c) => s + c.ingredient.prix * c.quantite, 0)),
          crepeId: null,
          personnalisee: true,
          composition,
        });
      }
    }

    // ---------- 3. Allergènes : vérifiés par le code, jamais par le navigateur ----------
    for (const l of lignes) {
      const conflits = new Set<string>();
      for (const c of l.composition) {
        for (const a of c.ingredient.allergenes) if (interdits.has(a.id)) conflits.add(a.nom);
      }
      if (conflits.size > 0) {
        throw new ErreurCommande(`Commande refusée : contient ${[...conflits].join(", ")} (allergène de ton profil)`);
      }
    }

    // ---------- 4. Stock nécessaire par ingrédient ----------
    const besoins = new Map<number, number>();
    const noms = new Map<number, string>();
    for (const l of lignes) {
      for (const c of l.composition) {
        besoins.set(c.ingredient.id, (besoins.get(c.ingredient.id) ?? 0) + l.quantite * c.quantite);
        noms.set(c.ingredient.id, c.ingredient.nom);
        if (!c.ingredient.disponible) throw new ErreurCommande(`« ${c.ingredient.nom} » n'est plus disponible`);
      }
    }
    for (const [id, besoin] of besoins) {
      const ing = [...crepes.flatMap((c) => c.ingredients.map((l) => l.ingredient)), ...ingredients].find((i) => i.id === id);
      if (ing && ing.quantiteStock < besoin) throw new ErreurCommande(`Stock insuffisant pour « ${noms.get(id)} »`);
    }

    const total = arrondir(lignes.reduce((s, l) => s + l.prixUnitaire * l.quantite, 0));

    // ---------- 5. Tout enregistrer d'un coup (tout ou rien) ----------
    const commande = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({ data: { userId: auth.user.id, mode, total } });

      for (const l of lignes) {
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            crepeId: l.crepeId,
            quantite: l.quantite,
            prixUnitaire: l.prixUnitaire,
            // Une crêpe personnalisée garde la liste de ses ingrédients
            ...(l.personnalisee
              ? { ingredients: { create: l.composition.map((c) => ({ ingredientId: c.ingredient.id, quantite: c.quantite })) } }
              : {}),
          },
        });
      }

      for (const [id, besoin] of besoins) {
        // Mise à jour conditionnelle : si le stock a changé entre-temps, rien n'est modifié
        const maj = await tx.ingredient.updateMany({
          where: { id, disponible: true, quantiteStock: { gte: besoin } },
          data: { quantiteStock: { decrement: besoin } },
        });
        if (maj.count !== 1) throw new ErreurCommande(`Stock insuffisant pour « ${noms.get(id)} »`);
        await tx.stockMovement.create({ data: { ingredientId: id, quantite: -besoin, raison: `Commande n°${order.id}` } });
      }

      return tx.order.findUniqueOrThrow({ where: { id: order.id }, include: INCLUDE_COMMANDE });
    });

    return NextResponse.json(formaterCommande(commande), { status: 201 });
  } catch (e) {
    if (e instanceof ErreurCommande) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}