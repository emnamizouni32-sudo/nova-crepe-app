import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { restockSchema } from "@/lib/validation";
import { codePrisma, lireId, versAdmin } from "@/lib/ingredients";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/ingredients/12/restock avec { "quantite": 20, "raison": "Livraison" } (ADMIN)
export async function POST(req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  const id = lireId((await params).id);
  if (!id) return NextResponse.json({ error: "Ingrédient introuvable" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = restockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { quantite, raison } = parsed.data;

  try {
    // Transaction : le stock augmente ET le mouvement est enregistré, ou rien du tout
    const [ingredient] = await prisma.$transaction([
      prisma.ingredient.update({
        where: { id },
        data: { quantiteStock: { increment: quantite } },
        include: { allergenes: true },
      }),
      prisma.stockMovement.create({ data: { ingredientId: id, quantite, raison } }),
    ]);
    return NextResponse.json(versAdmin(ingredient));
  } catch (e) {
    if (codePrisma(e) === "P2025") {
      return NextResponse.json({ error: "Ingrédient introuvable" }, { status: 404 });
    }
    throw e;
  }
}