import csv
import random
from pathlib import Path

random.seed(2026)

INTRO = [
    "je veux", "je voudrais", "j'aimerais", "donne-moi",
    "tu peux me proposer", "une envie de",
    "ce soir je prendrais", "pour le goûter je veux",
    "pour le déjeuner je veux", "il me faudrait",
    "je cherche", "je suis d'humeur pour",
    "propose-moi", "j'ai envie de",
]

SUCRE = [
    "quelque chose de sucré", "une crêpe sucrée", "un dessert",
    "une gourmandise", "un goûter", "du chocolat",
    "du nutella", "du miel", "du caramel", "des fraises",
    "une banane", "de la chantilly", "de la confiture",
    "du sucre", "des fruits", "une douceur",
    "un truc sucré", "quelque chose de doux",
]

SALE = [
    "quelque chose de salé", "une crêpe salée", "un vrai repas",
    "un déjeuner", "un dîner", "du fromage", "du jambon",
    "du thon", "un oeuf", "des champignons", "des épinards",
    "des légumes", "de l'emmental", "du poulet",
    "des lardons", "un truc salé",
]

NEUTRE_TYPE = [
    "surprenez-moi", "je ne sais pas quoi choisir", "peu importe",
    "n'importe quoi", "une crêpe", "quelque chose de bon",
    "au hasard", "ce que vous recommandez", "je suis indécis",
    "à vous de choisir", "une bonne crêpe", "ce qui est le meilleur",
]

LEGER = [
    "léger", "légère", "pas trop lourd", "pas trop copieux",
    "light", "frais", "peu calorique", "digeste", "diététique",
    "pas trop gras", "pas trop lourde", "qui ne pèse pas",
]

COPIEUX = [
    "copieux", "copieuse", "bien garni", "gourmand",
    "généreux", "consistant", "qui cale", "bien rempli",
    "j'ai très faim", "riche", "bien chargé", "qui nourrit bien",
]

LIENS = [
    "", "", "et", "avec", "plutôt", "vraiment",
    "s'il vous plaît", "merci", "aujourd'hui", "svp"
]


def bruit(texte: str) -> str:
    """Ajoute des imperfections dans les phrases."""
    if random.random() < 0.25:
        for a, b in (("é", "e"), ("è", "e"), ("ê", "e"), ("à", "a"), ("ç", "c")):
            texte = texte.replace(a, b)

    if random.random() < 0.15 and len(texte) > 6:
        i = random.randrange(1, len(texte) - 1)
        texte = texte[:i] + (texte[i] if random.random() < 0.5 else "") + texte[i:]

    if random.random() < 0.3:
        texte = texte.capitalize()

    if random.random() < 0.4:
        texte += random.choice([".", "!", " :)", "..."])

    return texte


def fabriquer():
    type_ = random.choices(
        ["SUCRE", "SALE", "NEUTRE"],
        weights=[40, 40, 20]
    )[0]

    legerete = random.choices(
        ["LEGER", "COPIEUX", "NEUTRE"],
        weights=[35, 30, 35]
    )[0]

    morceaux = [random.choice(INTRO)]

    if type_ == "SUCRE":
        morceaux += random.sample(SUCRE, random.choice([1, 1, 2]))
    elif type_ == "SALE":
        morceaux += random.sample(SALE, random.choice([1, 1, 2]))
    else:
        morceaux.append(random.choice(NEUTRE_TYPE))

    if legerete == "LEGER":
        morceaux.append(random.choice(LIENS) + " " + random.choice(LEGER))
    elif legerete == "COPIEUX":
        morceaux.append(random.choice(LIENS) + " " + random.choice(COPIEUX))

    phrase = " ".join(m for m in morceaux if m).replace("  ", " ").strip()

    return bruit(phrase), type_, legerete


if __name__ == "__main__":
    dossier = Path(__file__).parent / "donnees"
    dossier.mkdir(exist_ok=True)

    lignes = set()

    while len(lignes) < 1200:
        lignes.add(fabriquer())

    with open(dossier / "phrases.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["phrase", "type", "legerete"])
        w.writerows(sorted(lignes))

    print(f"{len(lignes)} phrases écrites dans {dossier / 'phrases.csv'}")