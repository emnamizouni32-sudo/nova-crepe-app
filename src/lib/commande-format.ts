// Met une commande Prisma sous la forme renvoyée par l'API

export const INCLUDE_COMMANDE = {
  user: { select: { nom: true, email: true } },
  items: {
    orderBy: { id: "asc" as const },
    include: {
      crepe: { select: { nom: true } },
      ingredients: { include: { ingredient: { select: { nom: true } } } },
    },
  },
};

type CommandeDb = {
  id: number;
  statut: string;
  total: number;
  mode: string;
  dateCreation: Date;
  dateMiseAJour: Date;
  user: { nom: string; email: string };
  items: {
    id: number;
    quantite: number;
    prixUnitaire: number;
    crepeId: number | null;
    crepe: { nom: string } | null;
    ingredients: { ingredientId: number; quantite: number; ingredient: { nom: string } }[];
  }[];
};

export function formaterCommande(c: CommandeDb) {
  return {
    id: c.id,
    statut: c.statut,
    total: c.total,
    mode: c.mode,
    dateCreation: c.dateCreation,
    dateMiseAJour: c.dateMiseAJour,
    client: { nom: c.user.nom, email: c.user.email },
    items: c.items.map((i) => ({
      id: i.id,
      crepeId: i.crepeId,
      quantite: i.quantite,
      prixUnitaire: i.prixUnitaire,
      nom: i.crepe?.nom ?? (i.ingredients.length > 0 ? "Crêpe personnalisée" : "Crêpe retirée du menu"),
      personnalisee: !i.crepeId && i.ingredients.length > 0,
      ingredients: i.ingredients.map((l) => ({ ingredientId: l.ingredientId, nom: l.ingredient.nom, quantite: l.quantite })),
    })),
  };
}