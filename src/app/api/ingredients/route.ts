import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { ingredientCreateSchema } from "@/lib/validation";
import { codePrisma, versAdmin, versClient } from "@/lib/ingredients";

// GET /api/ingredients (?type=SUCRE&categorie=fruit)
// CLIENT : seulement les ingrédients disponibles et en stock, sans les quantités.
// ADMIN : tout, avec le stock et l'alerte.
export async function GET(req: Request) {
  const auth = await requireRole(["ADMIN", "CLIENT"]);
  if (!auth.ok) return refus(auth.status);
  const estAdmin = auth.user.role === "ADMIN";

  const url = new URL(req.url);
  const type = url.searchParams.get("type")?.toUpperCase();
  const categorie = url.searchParams.get("categorie");

  const ingredients = await prisma.ingredient.findMany({
    where: {
      ...(estAdmin ? {} : { disponible: true, quantiteStock: { gt: 0 } }),
      ...(type ? { type } : {}),
      ...(categorie ? { categorie } : {}),
    },
    include: { allergenes: true },
    orderBy: [{ categorie: "asc" }, { nom: "asc" }],
  });
  return NextResponse.json(ingredients.map((i) => (estAdmin ? versAdmin(i) : versClient(i))));
}

// POST /api/ingredients : ajouter un ingrédient (ADMIN)
export async function POST(req: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  const body = await req.json().catch(() => null);
  const parsed = ingredientCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { allergenes, tags, quantiteStock, ...reste } = parsed.data;

  const ids = [...new Set(allergenes)];
  if (ids.length > 0 && (await prisma.allergen.count({ where: { id: { in: ids } } })) !== ids.length) {
    return NextResponse.json({ error: "Allergène inconnu" }, { status: 400 });
  }

  try {
    const ingredient = await prisma.ingredient.create({
      data: {
        ...reste,
        tags: JSON.stringify(tags),
        quantiteStock,
        allergenes: { connect: ids.map((id) => ({ id })) },
        // Chaque changement de stock laisse une trace, y compris le stock de départ
        ...(quantiteStock > 0 ? { mouvements: { create: { quantite: quantiteStock, raison: "Stock initial" } } } : {}),
      },
      include: { allergenes: true },
    });
    return NextResponse.json(versAdmin(ingredient), { status: 201 });
  } catch (e) {
    if (codePrisma(e) === "P2002") {
      return NextResponse.json({ error: "Un ingrédient porte déjà ce nom" }, { status: 409 });
    }
    throw e;
  }
}