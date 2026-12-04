import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export type Role = "ADMIN" | "CLIENT";

// 1. Lire la session (JWT)  2. Relire l'utilisateur ET son rôle en base  3. Comparer.
// Le rôle n'est jamais pris dans une valeur envoyée par le navigateur.
export async function requireRole(allowed: Role[]) {
  const session = await getSession();
  if (!session) return { ok: false as const, status: 401 as const };

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, nom: true, email: true, role: true },
  });
  if (!user) return { ok: false as const, status: 401 as const };

  if (!allowed.includes(user.role as Role)) {
    return { ok: false as const, status: 403 as const };
  }
  return { ok: true as const, user };
}

// Réponse JSON standard : 401 = non connecté, 403 = connecté mais pas le droit
export function refus(status: 401 | 403) {
  return NextResponse.json(
    { error: status === 401 ? "Non authentifié" : "Accès interdit" },
    { status }
  );
}