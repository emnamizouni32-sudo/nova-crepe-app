import Link from "next/link";
import { LogoEmblem } from "@/components/Logo";

export default function Accueil() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-br from-[#FDE7F1] via-[#F3EEFF] to-[#E6F2FD] px-6 text-center">
      <LogoEmblem size={180} />
      <h1 className="text-6xl font-bold">
        <span className="text-[#7B5EC9]">Nova</span> <span className="text-[#E0508C]">Crêpe</span>
      </h1>
      <p className="text-2xl italic text-[#6B4FB8]">La crêpe qui vous ressemble</p>
      <p className="max-w-xl text-lg text-[#3B2A55]">
        Composez votre crêpe selon vos goûts et vos allergies, commandez et suivez sa préparation.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-4">
        <Link
          href="/register"
          className="rounded-full bg-[#D93F7E] px-8 py-3 text-lg font-semibold text-white transition hover:bg-[#C2306B]"
        >
          Créer un compte
        </Link>
        <Link
          href="/login"
          className="rounded-full border-2 border-[#7B5EC9] bg-white/70 px-8 py-3 text-lg font-semibold text-[#7B5EC9] transition hover:bg-[#7B5EC9] hover:text-white"
        >
          Se connecter
        </Link>
      </div>
    </main>
  );
}