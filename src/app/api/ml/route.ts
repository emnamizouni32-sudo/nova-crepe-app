import { NextResponse } from "next/server";
import { requireRole, refus } from "@/lib/authorization";
import { calculerML } from "@/lib/ml";

// GET /api/ml : résultats des 3 modules de machine learning (ADMIN)
export async function GET() {
  const auth = await requireRole(["ADMIN"]);
  if (!auth.ok) return refus(auth.status);
  return NextResponse.json(await calculerML());
}