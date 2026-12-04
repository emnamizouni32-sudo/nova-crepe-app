// Mise en forme commune (prix, dates, couleurs des statuts)

// Pour changer la devise de toute l'application, modifie uniquement cette ligne
export const DEVISE = "DT";

export const prix = (n: number) => `${n.toFixed(2).replace(".", ",")} ${DEVISE}`;

export const dateHeure = (d: string | Date) =>
  new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

export const BADGE_STATUT: Record<string, string> = {
  RECUE: "bg-[#E6F2FD] text-[#2B6CB0]",
  EN_PREPARATION: "bg-[#FFF1C9] text-[#8A6100]",
  PRETE: "bg-[#D9F5E3] text-[#1F7A45]",
  TERMINEE: "bg-[#EFE7F8] text-[#5A4490]",
};