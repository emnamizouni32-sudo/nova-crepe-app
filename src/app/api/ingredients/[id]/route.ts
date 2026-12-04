import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { ingredientUpdateSchema } from "@/lib/validation";
import { codePrisma, lireId, versAdmin, versClient } from "@/lib/ingredients";

type Ctx = { params: Promise<{ id: string }> };

const introuvable = () => NextResponse.json({ error: "Ingrédient introuvable" }, { status: 404 });

// GET /api/ingredients/12
export async function GET(_req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN", "CLIENT"]);
  if (!auth.ok) return refus(auth.status);
  const estAdmin = auth.user.role === "ADMIN";

  const id = lireId((await params).id);
  if (!id) return introuvable();

  const ingredient = await prisma.ingredient.findUnique({ where: { id }, include: { allergenes: true } });
  // Un client ne voit pas un ingrédient indisponible ou épuisé
  if (!ingredient || (!estAdmin && (!ingredient.disponible || ingredient.quantiteStock <= 0))) {
    return introuvable();
  }
  return NextResponse.json(estAdmin ? versAdmin(ingredient) : versClient(ingredient));
}

// PATCH /api/ingredients/12 : modifier (ADMIN). Le stock se change avec /restock, pas ici.
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  const id = lireId((await params).id);
  if (!id) return introuvable();

  const body = await req.json().catch(() => null);
  if (body && typeof body === "object" && "quantiteStock" in body) {
    return NextResponse.json({ error: "Pour modifier le stock, utilisez /restock" }, { status: 400 });
  }
  const parsed = ingredientUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { allergenes, tags, ...reste } = parsed.data;
  if (Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "Aucune modification demandée" }, { status: 400 });
  }

  const ids = allergenes ? [...new Set(allergenes)] : undefined;
  if (ids && ids.length > 0 && (await prisma.allergen.count({ where: { id: { in: ids } } })) !== ids.length) {
    return NextResponse.json({ error: "Allergène inconnu" }, { status: 400 });
  }

  try {
    const ingredient = await prisma.ingredient.update({
      where: { id },
      data: {
        ...reste,
        ...(tags ? { tags: JSON.stringify(tags) } : {}),
        ...(ids ? { allergenes: { set: ids.map((a) => ({ id: a })) } } : {}),
      },
      include: { allergenes: true },
    });
    return NextResponse.json(versAdmin(ingredient));
  } catch (e) {
    const code = codePrisma(e);
    if (code === "P2025") return introuvable();
    if (code === "P2002") {
      return NextResponse.json({ error: "Un ingrédient porte déjà ce nom" }, { status: 409 });
    }
    throw e;
  }
}

// DELETE /api/ingredients/12 (ADMIN)
export async function DELETE(_req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  const id = lireId((await params).id);
  if (!id) return introuvable();

  try {
    await prisma.ingredient.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    const code = codePrisma(e);
    if (code === "P2025") return introuvable();
    if (code === "P2003") {
      return NextResponse.json(
        { error: "Cet ingrédient est utilisé dans une crêpe ou une commande. Passez-le en indisponible plutôt que de le supprimer." },
        { status: 409 }
      );
    }
    throw e;
  }
}