import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";

// GET /api/allergens : la liste des allergènes (pour cocher ses allergies)
export async function GET() {
  const auth = await requireRole(["ADMIN", "CLIENT"]);
  if (!auth.ok) return refus(auth.status);

  const allergenes = await prisma.allergen.findMany({ orderBy: { nom: "asc" } });
  return NextResponse.json(allergenes.map((a) => ({ id: a.id, nom: a.nom })));
}