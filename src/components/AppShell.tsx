import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
import NavLinks from "@/components/NavLinks";
import { LogoEmblem } from "@/components/Logo";

const LIENS_CLIENT = [
  { href: "/dashboard", label: "Accueil" },
  { href: "/menu", label: "Menu" },
  { href: "/composer", label: "Composer" },
  { href: "/commandes", label: "Mes commandes" },
  { href: "/profil", label: "Mon profil" },
];
const LIENS_ADMIN = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/commandes", label: "Commandes" },
  { href: "/admin/stock", label: "Stock" },
  { href: "/admin/menu", label: "Menu" },
];

// Cadre commun de toutes les pages connectées : en-tête avec le logo, la navigation selon le rôle et la déconnexion
export default function AppShell({ user, children }: { user: { nom: string; role: string }; children: React.ReactNode }) {
  const estAdmin = user.role === "ADMIN";
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FDE7F1] via-[#F3EEFF] to-[#E6F2FD]">
      <header className="sticky top-0 z-10 border-b border-white/60 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href={estAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-2">
            <LogoEmblem size={40} />
            <span className="text-xl font-bold">
              <span className="text-[#7B5EC9]">Nova</span> <span className="text-[#E0508C]">Crêpe</span>
            </span>
          </Link>
          <NavLinks liens={estAdmin ? LIENS_ADMIN : LIENS_CLIENT} avecPanier={!estAdmin} />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-[#5A4490] sm:block">
              {user.nom} · {estAdmin ? "Administrateur" : "Client"}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}