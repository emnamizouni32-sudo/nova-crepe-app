import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { NovaLogo } from "@/components/Logo";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#FDE7F1] via-[#F3EEFF] to-[#E6F2FD] px-4 py-10">
      <section className="flex w-full max-w-md flex-col items-center gap-6 rounded-3xl bg-white/90 p-8 shadow-xl shadow-[#C9A8F0]/30">
        <Link href="/" aria-label="Retour à l'accueil">
          <NovaLogo size={84} />
        </Link>
        <h1 className="text-2xl font-bold text-[#3B2A55]">Connexion</h1>
        <AuthForm mode="login" />
        <p className="text-sm text-[#5A4490]">
          Pas encore de compte ?{" "}
          <Link href="/register" className="font-semibold text-[#D93F7E] underline">
            Créer un compte
          </Link>
        </p>
      </section>
    </main>
  );
}