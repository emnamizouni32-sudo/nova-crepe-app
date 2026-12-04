import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { lireTags } from "@/lib/ingredients";
import { recommander, type Souhait } from "@/lib/recommandation";
import { chargerAffinites, chargerIngredientsReco, chargerPopularite } from "@/lib/reco-data";

// GET /api/recommendations?type=SUCRE&tags=chocolat,fruits&legerete=4 (CLIENT)
// Sans paramètre, on utilise le profil alimentaire du client.
export async function GET(req: Request) {
  const auth = await requireRole(["CLIENT"]);
  if (!auth.ok) return refus(auth.status);

  const pref = await prisma.preference.findUnique({
    where: { userId: auth.user.id },
    include: { allergenes: { select: { id: true } } },
  });

  const url = new URL(req.url);
  const typeParam = url.searchParams.get("type")?.toUpperCase();
  const tagsParam = url.searchParams.get("tags");
  const legereteParam = Number(url.searchParams.get("legerete"));

  const typeProfil = pref?.typePrefere === "SUCRE" || pref?.typePrefere === "SALE" ? pref.typePrefere : undefined;
  const type = typeParam === "SUCRE" || typeParam === "SALE" ? typeParam : typeParam ? undefined : typeProfil;

  const souhait: Souhait = {
    type,
    tags: tagsParam !== null
      ? tagsParam.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)
      : pref ? lireTags(pref.tagsFavoris) : [],
    legerete: Number.isInteger(legereteParam) && legereteParam >= 1 && legereteParam <= 5
      ? legereteParam
      : pref?.niveauLegerete ?? 3,
  };

  const [ingredients, popularite, affinites] = await Promise.all([chargerIngredientsReco(), chargerPopularite(), chargerAffinites()]);
  const propositions = recommander({
    ingredients,
    allergenesInterdits: (pref?.allergenes ?? []).map((a) => a.id),
    souhait,
    popularite,
    affinites,
  });
  return NextResponse.json({ souhait, propositions });
}