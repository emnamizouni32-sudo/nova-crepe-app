import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, refus } from "@/lib/authorization";
import { preferenceSchema } from "@/lib/validation";
import { lireTags } from "@/lib/ingredients";

const SELECTION = { allergenes: { select: { id: true } } };

type PreferenceDb = {
  typePrefere: string;
  niveauLegerete: number;
  tagsFavoris: string;
  allergenes: { id: number }[];
};

const formater = (p: PreferenceDb) => ({
  typePrefere: p.typePrefere,
  niveauLegerete: p.niveauLegerete,
  tagsFavoris: lireTags(p.tagsFavoris),
  allergenes: p.allergenes.map((a) => a.id),
});

// GET /api/profile/preferences : le profil alimentaire du client connecté
export async function GET() {
  const auth = await requireRole(["CLIENT"]);
  if (!auth.ok) return refus(auth.status);

  const pref = await prisma.preference.upsert({
    where: { userId: auth.user.id },
    create: { userId: auth.user.id },
    update: {},
    include: SELECTION,
  });
  return NextResponse.json(formater(pref));
}

// PATCH /api/profile/preferences : modifier son profil (les champs absents ne changent pas)
export async function PATCH(req: Request) {
  const auth = await requireRole(["CLIENT"]);
  if (!auth.ok) return refus(auth.status);

  const body = await req.json().catch(() => null);
  const parsed = preferenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { typePrefere, niveauLegerete, tagsFavoris, allergenes } = parsed.data;

  const ids = allergenes ? [...new Set(allergenes)] : undefined;
  if (ids && ids.length > 0 && (await prisma.allergen.count({ where: { id: { in: ids } } })) !== ids.length) {
    return NextResponse.json({ error: "Allergène inconnu" }, { status: 400 });
  }

  const champs = {
    ...(typePrefere ? { typePrefere } : {}),
    ...(niveauLegerete ? { niveauLegerete } : {}),
    ...(tagsFavoris ? { tagsFavoris: JSON.stringify(tagsFavoris) } : {}),
  };
  const pref = await prisma.preference.upsert({
    where: { userId: auth.user.id },
    create: { userId: auth.user.id, ...champs, ...(ids ? { allergenes: { connect: ids.map((id) => ({ id })) } } : {}) },
    update: { ...champs, ...(ids ? { allergenes: { set: ids.map((id) => ({ id })) } } : {}) },
    include: SELECTION,
  });
  return NextResponse.json(formater(pref));
}