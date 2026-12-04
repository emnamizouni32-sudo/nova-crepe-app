import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { crepeCreateSchema } from "@/lib/validation";
import { codePrisma } from "@/lib/ingredients";
import { INCLUDE_CREPE, formaterCrepe } from "@/lib/crepes";

// GET /api/crepes : le menu.
// CLIENT : crêpes disponibles, avec les conflits d'allergènes de son profil.  ADMIN : toutes.
export async function GET() {
  const auth = await requireRole(["ADMIN", "CLIENT"]);
  if (!auth.ok) return refus(auth.status);
  const estAdmin = auth.user.role === "ADMIN";

  let interdits: Set<number> | undefined;
  if (!estAdmin) {
    const pref = await prisma.preference.findUnique({
      where: { userId: auth.user.id },
      select: { allergenes: { select: { id: true } } },
    });
    interdits = new Set((pref?.allergenes ?? []).map((a) => a.id));
  }

  const crepes = await prisma.crepe.findMany({
    where: estAdmin ? {} : { disponible: true },
    include: INCLUDE_CREPE,
    orderBy: { nom: "asc" },
  });
  return NextResponse.json(crepes.map((c) => formaterCrepe(c, interdits)));
}

// POST /api/crepes : ajouter une crêpe au menu (ADMIN)
export async function POST(req: Request) {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  const body = await req.json().catch(() => null);
  const parsed = crepeCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { ingredients, ...reste } = parsed.data;

  const ids = ingredients.map((l) => l.ingredientId);
  if (new Set(ids).size !== ids.length) {
    return NextResponse.json({ error: "Ingrédient en double dans la crêpe" }, { status: 400 });
  }
  if ((await prisma.ingredient.count({ where: { id: { in: ids } } })) !== ids.length) {
    return NextResponse.json({ error: "Ingrédient inconnu" }, { status: 400 });
  }

  try {
    const crepe = await prisma.crepe.create({
      data: { ...reste, ingredients: { create: ingredients.map((l) => ({ ingredientId: l.ingredientId, quantite: l.quantite })) } },
      include: INCLUDE_CREPE,
    });
    return NextResponse.json(formaterCrepe(crepe), { status: 201 });
  } catch (e) {
    if (codePrisma(e) === "P2002") {
      return NextResponse.json({ error: "Une crêpe porte déjà ce nom" }, { status: 409 });
    }
    throw e;
  }
}