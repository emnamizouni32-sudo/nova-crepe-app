import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import type { Role } from "@/lib/authorization";

// Pour les PAGES : sans session -> /login ; mauvais rôle -> son propre espace.
// Le rôle est relu en base, jamais pris dans le navigateur.
export async function requirePage(roles: Role[]) {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, nom: true, email: true, role: true, createdAt: true },
  });
  if (!user) redirect("/login");

  if (!roles.includes(user.role as Role)) {
    redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
  }
  return user;
}