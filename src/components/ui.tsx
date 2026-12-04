// Petits éléments d'interface réutilisables (couleurs de Nova Crêpe : rose, mauve et bleu pastel)

export const ui = {
  carte: "rounded-3xl bg-white/90 p-6 shadow-lg shadow-[#C9A8F0]/25",
  bouton:
    "rounded-full bg-[#D93F7E] px-6 py-2.5 font-semibold text-white transition hover:bg-[#C2306B] disabled:cursor-not-allowed disabled:opacity-50",
  boutonLeger:
    "rounded-full border-2 border-[#7B5EC9] px-5 py-2 font-semibold text-[#7B5EC9] transition hover:bg-[#7B5EC9] hover:text-white disabled:cursor-not-allowed disabled:opacity-50",
  champ:
    "w-full rounded-xl border border-[#E6DCF2] bg-white px-4 py-2.5 text-[#3B2A55] outline-none focus:border-[#7B5EC9] focus:ring-2 focus:ring-[#C9A8F0]",
  etiquette: "flex flex-col gap-1 text-sm font-semibold text-[#5A4490]",
};

export function Titre({ titre, sous }: { titre: string; sous?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-bold text-[#3B2A55]">{titre}</h1>
      {sous && <p className="mt-1 text-[#5A4490]">{sous}</p>}
    </div>
  );
}

export function Badge({ children, className = "bg-[#F3EEFF] text-[#5A4490]" }: { children: React.ReactNode; className?: string }) {
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${className}`}>{children}</span>;
}

export function Erreur({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-[#FDE7EF] px-4 py-3 text-sm text-[#B0245C]">
      {message}
    </p>
  );
}

export function Succes({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="status" className="rounded-xl bg-[#D9F5E3] px-4 py-3 text-sm text-[#1F7A45]">
      {message}
    </p>
  );
}

export function Chargement() {
  return <p className="py-10 text-center text-[#7B5EC9]">Chargement…</p>;
}

export function Vide({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl bg-[#F3EEFF] px-4 py-8 text-center text-[#5A4490]">{children}</p>;
}