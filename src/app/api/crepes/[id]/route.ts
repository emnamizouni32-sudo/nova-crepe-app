import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { crepeUpdateSchema } from "@/lib/validation";
import { codePrisma, lireId } from "@/lib/ingredients";
import { INCLUDE_CREPE, formaterCrepe } from "@/lib/crepes";

type Ctx = { params: Promise<{ id: string }> };

const introuvable = () => NextResponse.json({ error: "Crêpe introuvable" }, { status: 404 });

// GET /api/crepes/3
export async function GET(_req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN", "CLIENT"]);
  if (!auth.ok) return refus(auth.status);
  const estAdmin = auth.user.role === "ADMIN";

  const id = lireId((await params).id);
  if (!id) return introuvable();

  const crepe = await prisma.crepe.findUnique({ where: { id }, include: INCLUDE_CREPE });
  if (!crepe || (!estAdmin && !crepe.disponible)) return introuvable();
  return NextResponse.json(formaterCrepe(crepe));
}

// PATCH /api/crepes/3 : modifier (ADMIN). Si "ingredients" est envoyé, la liste est remplacée.
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  const id = lireId((await params).id);
  if (!id) return introuvable();

  const body = await req.json().catch(() => null);
  const parsed = crepeUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  if (Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "Aucune modification demandée" }, { status: 400 });
  }
  const { ingredients, ...reste } = parsed.data;

  if (ingredients) {
    const ids = ingredients.map((l) => l.ingredientId);
    if (new Set(ids).size !== ids.length) {
      return NextResponse.json({ error: "Ingrédient en double dans la crêpe" }, { status: 400 });
    }
    if ((await prisma.ingredient.count({ where: { id: { in: ids } } })) !== ids.length) {
      return NextResponse.json({ error: "Ingrédient inconnu" }, { status: 400 });
    }
  }

  try {
    const crepe = await prisma.crepe.update({
      where: { id },
      data: {
        ...reste,
        ...(ingredients
          ? { ingredients: { deleteMany: {}, create: ingredients.map((l) => ({ ingredientId: l.ingredientId, quantite: l.quantite })) } }
          : {}),
      },
      include: INCLUDE_CREPE,
    });
    return NextResponse.json(formaterCrepe(crepe));
  } catch (e) {
    const code = codePrisma(e);
    if (code === "P2025") return introuvable();
    if (code === "P2002") return NextResponse.json({ error: "Une crêpe porte déjà ce nom" }, { status: 409 });
    throw e;
  }
}

// DELETE /api/crepes/3 (ADMIN) : les anciennes commandes gardent leur ligne, sans lien vers le menu
export async function DELETE(_req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  const id = lireId((await params).id);
  if (!id) return introuvable();

  try {
    await prisma.crepe.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (codePrisma(e) === "P2025") return introuvable();
    throw e;
  }
}