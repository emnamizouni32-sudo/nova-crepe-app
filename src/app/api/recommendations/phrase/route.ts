import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { phraseSchema } from "@/lib/validation";
import { lireTags } from "@/lib/ingredients";
import { interpreterPhrase } from "@/lib/phrase";
import { predireIntention } from "@/lib/ml/intention";
import { recommander, type Souhait } from "@/lib/recommandation";
import { chargerAffinites, chargerIngredientsReco, chargerPopularite } from "@/lib/reco-data";

const SEUIL_CONFIANCE = 0.6;

// POST /api/recommendations/phrase avec { "texte": "sucré, pas trop lourd, avec du chocolat" } (CLIENT)
// 1. Le modèle de machine learning (Naive Bayes, module M1) devine le type et la légèreté.
//    S'il n'est pas assez sûr de lui, on utilise les règles de mots-clés à la place.
// 2. Les ingrédients cités (chocolat, fruits...) sont repérés par mots-clés.
// 3. Le moteur de règles compose les crêpes. Les allergènes sont TOUJOURS gérés par le code, jamais par le modèle.
export async function POST(req: Request) {
  const auth = await requireRole(["CLIENT"]);
  if (!auth.ok) return refus(auth.status);

  const body = await req.json().catch(() => null);
  const parsed = phraseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const texte = parsed.data.texte;

  const [pref, ingredients, popularite, affinites] = await Promise.all([
    prisma.preference.findUnique({
      where: { userId: auth.user.id },
      include: { allergenes: { select: { id: true } } },
    }),
    chargerIngredientsReco(),
    chargerPopularite(),
    chargerAffinites(),
  ]);

  const tagsConnus = [...new Set(ingredients.flatMap((i) => i.tags))];
  const regles = interpreterPhrase(texte, tagsConnus);
  const ml = predireIntention(texte);

  // Type : le modèle s'il est sûr, sinon les règles
  const typeConfiant = ml.type.probabilite >= SEUIL_CONFIANCE;
  const type = typeConfiant ? (ml.type.classe === "NEUTRE" ? undefined : (ml.type.classe as "SUCRE" | "SALE")) : regles.type;
  // Légèreté : idem
  const legereteConfiante = ml.legerete.probabilite >= SEUIL_CONFIANCE;
  const legerete = legereteConfiante
    ? ml.legerete.classe === "LEGER" ? 5 : ml.legerete.classe === "COPIEUX" ? 2 : undefined
    : regles.legerete;

  const souhait: Souhait = {
    type: type ?? (pref?.typePrefere === "SUCRE" || pref?.typePrefere === "SALE" ? pref.typePrefere : undefined),
    tags: regles.tags.length > 0 ? regles.tags : pref ? lireTags(pref.tagsFavoris) : [],
    legerete: legerete ?? pref?.niveauLegerete ?? 3,
  };

  const compris = [
    ...(type ? [type === "SUCRE" ? "sucré" : "salé"] : []),
    ...(legerete ? [legerete === 5 ? "léger" : "copieux"] : []),
    ...regles.tags,
  ];

  const propositions = recommander({
    ingredients,
    allergenesInterdits: (pref?.allergenes ?? []).map((a) => a.id),
    souhait,
    popularite,
    affinites,
  });
  return NextResponse.json({
    compris,
    methode: "Naive Bayes (machine learning) + mots-clés",
    intention: {
      type: { classe: ml.type.classe, confiance: Math.round(ml.type.probabilite * 100) },
      legerete: { classe: ml.legerete.classe, confiance: Math.round(ml.legerete.probabilite * 100) },
    },
    souhait,
    propositions,
  });
}