import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { lireId } from "@/lib/ingredients";
import { INCLUDE_COMMANDE, formaterCommande } from "@/lib/commande-format";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/orders/12 : le détail et le statut d'une commande.
// Un client ne voit que SES commandes (pour les autres : 404, on ne révèle même pas qu'elles existent).
export async function GET(_req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN", "CLIENT"]);
  if (!auth.ok) return refus(auth.status);

  const id = lireId((await params).id);
  const commande = id ? await prisma.order.findUnique({ where: { id }, include: INCLUDE_COMMANDE }) : null;
  const interdit = commande && auth.user.role !== "ADMIN" && commande.userId !== auth.user.id;
  if (!commande || interdit) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }
  return NextResponse.json(formaterCommande(commande));
}