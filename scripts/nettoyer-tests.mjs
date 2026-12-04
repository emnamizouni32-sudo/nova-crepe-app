// Supprime tout ce que les scripts de test ont créé (comptes @test.com, commandes, ingrédients de test)
// et REMET le stock consommé par les commandes de test. Les données de démonstration ne sont pas touchées.
// Lancer : node scripts/nettoyer-tests.mjs
try { process.loadEnvFile(".env"); } catch {}
import pkg from "@prisma/client";

const prisma = new pkg.PrismaClient();
const comptesTest = { email: { endsWith: "@test.com" } };

const commandes = await prisma.order.findMany({ where: { user: comptesTest }, select: { id: true } });
for (const c of commandes) {
  const raison = `Commande n°${c.id}`;
  const mouvements = await prisma.stockMovement.findMany({ where: { raison } });
  for (const m of mouvements) {
    // m.quantite est négatif pour une sortie : décrémenter d'un nombre négatif remet le stock
    await prisma.ingredient.update({ where: { id: m.ingredientId }, data: { quantiteStock: { decrement: m.quantite } } });
  }
  await prisma.stockMovement.deleteMany({ where: { raison } });
}
await prisma.order.deleteMany({ where: { user: comptesTest } });
const comptes = await prisma.user.deleteMany({ where: comptesTest });
await prisma.crepe.deleteMany({ where: { nom: { startsWith: "Crêpe test" } } });
const ingredients = await prisma.ingredient.deleteMany({ where: { OR: [{ nom: { startsWith: "Rare-" } }, { nom: { startsWith: "Test-" } }] } });

console.log(`Nettoyage : ${comptes.count} comptes, ${commandes.length} commandes et ${ingredients.count} ingrédients de test supprimés, stock remis.`);
await prisma.$disconnect();