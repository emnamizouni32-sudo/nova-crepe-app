import { NextResponse } from "next/server";
import { requireRole, refus } from "@/lib/authorization";

// Route de démonstration : réservée aux administrateurs
export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);

  return NextResponse.json({ message: "Bienvenue dans l'espace admin", user: auth.user });
}