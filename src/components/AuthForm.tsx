"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? "Une erreur est survenue");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Impossible de joindre le serveur");
    } finally {
      setLoading(false);
    }
  }

  const label = "flex flex-col gap-1 text-sm font-semibold text-[#5A4490]";
  const champ =
    "w-full rounded-xl border border-[#E6DCF2] bg-white px-4 py-3 text-base font-normal text-[#3B2A55] outline-none focus:border-[#7B5EC9] focus:ring-2 focus:ring-[#C9A8F0]";

  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col gap-4">
      {mode === "register" && (
        <label className={label}>
          Nom
          <input name="nom" required minLength={2} autoComplete="name" className={champ} />
        </label>
      )}
      <label className={label}>
        Email
        <input name="email" type="email" required autoComplete="email" className={champ} />
      </label>
      <label className={label}>
        Mot de passe
        <input
          name="password"
          type="password"
          required
          minLength={mode === "register" ? 8 : 1}
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          className={champ}
        />
      </label>
      {error && (
        <p role="alert" className="rounded-xl bg-[#FDE7EF] px-4 py-3 text-sm text-[#B0245C]">
          {error}
        </p>
      )}
      <button
        disabled={loading}
        className="rounded-full bg-[#D93F7E] px-6 py-3 text-lg font-semibold text-white transition hover:bg-[#C2306B] disabled:opacity-60"
      >
        {loading ? "Patientez..." : mode === "login" ? "Se connecter" : "Créer mon compte"}
      </button>
    </form>
  );
}