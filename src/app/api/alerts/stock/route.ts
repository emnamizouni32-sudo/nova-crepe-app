import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { versAdmin } from "@/lib/ingredients";

// GET /api/alerts/stock : les ingrédients dont le stock est sous le seuil d'alerte (ADMIN)
export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  // Prisma ne compare pas deux colonnes entre elles : on filtre ensuite en JavaScript
  const ingredients = await prisma.ingredient.findMany({
    include: { allergenes: true },
    orderBy: [{ categorie: "asc" }, { nom: "asc" }],
  });
  return NextResponse.json(ingredients.filter((i) => i.quantiteStock <= i.seuilAlerte).map((i) => versAdmin(i)));
}