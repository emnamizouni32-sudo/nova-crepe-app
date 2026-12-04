import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { createSession } from "@/lib/session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { nom, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Cet email est déjà utilisé" }, { status: 409 });
  }

  const hash = await bcrypt.hash(password, 10);

  try {
    // Le rôle n'est JAMAIS lu dans la requête : tout nouveau compte est CLIENT.
    // On crée aussi un profil alimentaire vide, à compléter plus tard.
    const user = await prisma.user.create({
      data: { nom, email, motDePasse: hash, role: "CLIENT", preference: { create: {} } },
    });
    await createSession(user.id);
    return NextResponse.json(
      { id: user.id, nom: user.nom, email: user.email, role: user.role },
      { status: 201 }
    );
  } catch (e) {
    // Deux inscriptions simultanées avec le même email : la base refuse (P2002)
    if (typeof e === "object" && e !== null && "code" in e && e.code === "P2002") {
      return NextResponse.json({ error: "Cet email est déjà utilisé" }, { status: 409 });
    }
    throw e;
  }
}