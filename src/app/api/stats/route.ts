import { NextResponse } from "next/server";
import { requireRole, refus } from "@/lib/authorization";
import { calculerStats } from "@/lib/stats";

// GET /api/stats : indicateurs du tableau de bord (ADMIN)
export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);
  return NextResponse.json(await calculerStats());
}