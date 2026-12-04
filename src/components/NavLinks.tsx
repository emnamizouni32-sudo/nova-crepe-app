"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePanier } from "@/components/CartProvider";

export default function NavLinks({ liens, avecPanier }: { liens: { href: string; label: string }[]; avecPanier: boolean }) {
  const chemin = usePathname();
  const { nombre } = usePanier();

  const tous = avecPanier ? [...liens, { href: "/panier", label: nombre > 0 ? `Panier (${nombre})` : "Panier" }] : liens;
  return (
    <nav className="flex flex-wrap items-center gap-1">
      {tous.map((l) => {
        const actif = l.href === "/dashboard" || l.href === "/admin" ? chemin === l.href : chemin.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              actif ? "bg-[#7B5EC9] text-white" : "text-[#5A4490] hover:bg-[#F3EEFF]"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}