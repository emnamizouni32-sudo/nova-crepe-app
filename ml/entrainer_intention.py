import csv
import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

from sklearn.feature_extraction.text import CountVectorizer
from sklearn.metrics import (
    ConfusionMatrixDisplay,
    accuracy_score,
    classification_report,
    confusion_matrix
)
from sklearn.model_selection import (
    StratifiedKFold,
    cross_val_score,
    train_test_split
)
from sklearn.naive_bayes import MultinomialNB


RACINE = Path(__file__).resolve().parent.parent
RESULTATS = RACINE / "ml" / "resultats"
RESULTATS.mkdir(parents=True, exist_ok=True)


def analyseur(texte: str):
    """Découpage en mots sans accents et ajout des paires de mots."""
    t = unicodedata.normalize("NFD", texte.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    mots = [m for m in re.findall(r"[a-z0-9]+", t) if len(m) >= 2]
    return mots + [a + " " + b for a, b in zip(mots, mots[1:])]


def charger():
    with open(RACINE / "ml" / "donnees" / "phrases.csv", encoding="utf-8") as f:
        lignes = list(csv.DictReader(f))

    return (
        [l["phrase"] for l in lignes],
        [l["type"] for l in lignes],
        [l["legerete"] for l in lignes]
    )


phrases, types, legeretes = charger()

etiquettes = np.array([f"{a}|{b}" for a, b in zip(types, legeretes)])

idx_train, idx_test = train_test_split(
    np.arange(len(phrases)),
    test_size=0.2,
    random_state=42,
    stratify=etiquettes
)

vect = CountVectorizer(analyzer=analyseur, min_df=2)

X_train = vect.fit_transform([phrases[i] for i in idx_train])
X_test = vect.transform([phrases[i] for i in idx_test])

rapport = [
    "# Évaluation du module M1 : compréhension de la phrase (Naive Bayes)\n",
    f"- Phrases : **{len(phrases)}** (synthétiques), entraînement : **{len(idx_train)}**, test : **{len(idx_test)}**",
    f"- Vocabulaire retenu : **{len(vect.vocabulary_)}** mots ou paires de mots\n",
    "> Les phrases sont fabriquées à partir de modèles : les scores sont donc plus optimistes que sur de vraies demandes de clients.\n",
]

modele = {
    "description": "Naive Bayes multinomial (alpha=1) sur mots et paires de mots",
    "vocabulaire": {mot: int(i) for mot, i in vect.vocabulary_.items()},
    "classes": {},
    "logPrior": {},
    "logProb": {},
    "metriques": {},
}

modeles_sk = {}

for nom, y in (("type", types), ("legerete", legeretes)):
    y_train = [y[i] for i in idx_train]
    y_test = [y[i] for i in idx_test]

    nb = MultinomialNB(alpha=1.0).fit(X_train, y_train)
    modeles_sk[nom] = nb

    predit = nb.predict(X_test)
    exactitude = accuracy_score(y_test, predit)

    majoritaire = Counter(y_train).most_common(1)[0][0]
    base = accuracy_score(y_test, [majoritaire] * len(y_test))

    cv = cross_val_score(
        MultinomialNB(alpha=1.0),
        X_train,
        y_train,
        cv=StratifiedKFold(5, shuffle=True, random_state=0)
    )

    classes = list(nb.classes_)
    matrice = confusion_matrix(y_test, predit, labels=classes)

    fig, ax = plt.subplots(figsize=(4.2, 3.8))
    ConfusionMatrixDisplay(
        matrice,
        display_labels=classes
    ).plot(ax=ax, cmap="PuRd", colorbar=False)

    ax.set_title(f"Matrice de confusion : {nom}")
    fig.tight_layout()
    fig.savefig(RESULTATS / f"matrice_{nom}.png", dpi=150)
    plt.close(fig)

    rapport += [
        f"## Classifieur « {nom} »\n",
        f"- Exactitude sur le test : **{exactitude:.1%}**",
        f"- Base de référence (toujours répondre « {majoritaire} ») : {base:.1%}",
        f"- Validation croisée à 5 plis (entraînement) : {cv.mean():.1%} ± {cv.std():.1%}\n",
        "```",
        classification_report(y_test, predit, digits=3),
        "```\n",
        f"![matrice {nom}](matrice_{nom}.png)\n",
    ]

    modele["classes"][nom] = classes
    modele["logPrior"][nom] = [float(v) for v in nb.class_log_prior_]
    modele["logProb"][nom] = [
        [float(v) for v in ligne] for ligne in nb.feature_log_prob_
    ]

    modele["metriques"][nom] = {
        "exactitude": round(float(exactitude), 4),
        "reference": round(float(base), 4),
        "validationCroisee": round(float(cv.mean()), 4)
    }

    print(
        f"{nom} : exactitude {exactitude:.1%} "
        f"(référence {base:.1%}), validation croisée {cv.mean():.1%}"
    )


# Phrases de contrôle : vérification des probabilités
controle = [
    "Je veux quelque chose de sucré, pas trop lourd, avec du chocolat et des fruits.",
    "Un truc salé et copieux avec du fromage",
    "surprenez-moi",
    "une crêpe légère aux fraises",
    "j'ai très faim, un repas bien garni avec du jambon",
    "dessert frais svp",
]

verif = []

for ph in controle:
    x = vect.transform([ph])

    verif.append({
        "phrase": ph,
        **{
            nom: {
                c: float(p)
                for c, p in zip(nb.classes_, nb.predict_proba(x)[0])
            }
            for nom, nb in modeles_sk.items()
        }
    })


(RACINE / "src" / "lib" / "ml").mkdir(parents=True, exist_ok=True)

(RACINE / "src" / "lib" / "ml" / "modele_intention.json").write_text(
    json.dumps(modele, ensure_ascii=False),
    encoding="utf-8"
)

(RESULTATS / "verification.json").write_text(
    json.dumps(verif, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

(RESULTATS / "evaluation.md").write_text(
    "\n".join(rapport),
    encoding="utf-8"
)

print("Modèle exporté dans src/lib/ml/modele_intention.json")
print("Rapport exporté dans ml/resultats/evaluation.md")
print("Matrices de confusion générées.")