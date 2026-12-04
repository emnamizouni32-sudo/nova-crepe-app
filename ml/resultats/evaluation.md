# Évaluation du module M1 : compréhension de la phrase (Naive Bayes)

- Phrases : **1200** (synthétiques), entraînement : **960**, test : **240**
- Vocabulaire retenu : **666** mots ou paires de mots

> Les phrases sont fabriquées à partir de modèles : les scores sont donc plus optimistes que sur de vraies demandes de clients.

## Classifieur « type »

- Exactitude sur le test : **95.0%**
- Base de référence (toujours répondre « SUCRE ») : 40.8%
- Validation croisée à 5 plis (entraînement) : 98.2% ± 0.8%

```
              precision    recall  f1-score   support

      NEUTRE      1.000     0.854     0.921        48
        SALE      0.959     0.989     0.974        94
       SUCRE      0.922     0.959     0.940        98

    accuracy                          0.950       240
   macro avg      0.960     0.934     0.945       240
weighted avg      0.952     0.950     0.950       240

```

![matrice type](matrice_type.png)

## Classifieur « legerete »

- Exactitude sur le test : **93.3%**
- Base de référence (toujours répondre « LEGER ») : 36.2%
- Validation croisée à 5 plis (entraînement) : 87.7% ± 2.5%

```
              precision    recall  f1-score   support

     COPIEUX      1.000     0.905     0.950        74
       LEGER      0.952     0.920     0.936        87
      NEUTRE      0.865     0.975     0.917        79

    accuracy                          0.933       240
   macro avg      0.939     0.933     0.934       240
weighted avg      0.938     0.933     0.934       240

```

![matrice legerete](matrice_legerete.png)
