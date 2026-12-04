import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { statutSchema } from "@/lib/validation";
import { lireId } from "@/lib/ingredients";
import { statutSuivant } from "@/lib/commande";
import { INCLUDE_COMMANDE, formaterCommande } from "@/lib/commande-format";

type Ctx = { params: Promise<{ id: string }> };

// PATCH /api/orders/12/status avec { "statut": "EN_PREPARATION" } (ADMIN)
// Le statut avance d'une seule étape : reçue > en préparation > prête > terminée.
export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  const id = lireId((await params).id);
  const commande = id ? await prisma.order.findUnique({ where: { id }, select: { id: true, statut: true } }) : null;
  if (!id || !commande) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = statutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  if (parsed.data.statut !== statutSuivant(commande.statut)) {
    return NextResponse.json(
      { error: `Passage interdit : ${commande.statut} vers ${parsed.data.statut}` },
      { status: 409 }
    );
  }

  // Mise à jour conditionnelle : si quelqu'un a déjà changé le statut, on refuse
  const maj = await prisma.order.updateMany({
    where: { id, statut: commande.statut },
    data: { statut: parsed.data.statut },
  });
  if (maj.count !== 1) {
    return NextResponse.json({ error: "Le statut a déjà changé, recharge la liste" }, { status: 409 });
  }

  const apres = await prisma.order.findUniqueOrThrow({ where: { id }, include: INCLUDE_COMMANDE });
  return NextResponse.json(formaterCommande(apres));
}