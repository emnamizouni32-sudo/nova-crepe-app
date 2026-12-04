import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { lireId } from "@/lib/ingredients";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/ingredients/12/movements : les 100 derniers mouvements de stock (ADMIN)
export async function GET(_req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  const id = lireId((await params).id);
  const ingredient = id ? await prisma.ingredient.findUnique({ where: { id }, select: { id: true } }) : null;
  if (!id || !ingredient) {
    return NextResponse.json({ error: "Ingrédient introuvable" }, { status: 404 });
  }

  const mouvements = await prisma.stockMovement.findMany({
    where: { ingredientId: id },
    orderBy: [{ date: "desc" }, { id: "desc" }],
    take: 100,
  });
  return NextResponse.json(
    mouvements.map((m) => ({ id: m.id, quantite: m.quantite, raison: m.raison, date: m.date }))
  );
}