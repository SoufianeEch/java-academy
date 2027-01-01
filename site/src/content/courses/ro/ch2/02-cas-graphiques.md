---
id: ch2-cas-graphiques
title: Les quatre issues possibles d’un PL
chapter: ch2
order: 2
updated: 2027-01-01
objectives:
  - "Reconnaître les quatre cas : optimum unique, infinité d’optimums, solution non bornée, problème infaisable"
  - Expliquer chaque cas par la géométrie de la région et de la droite objectif
  - Distinguer une région non bornée d’une solution non bornée
sources:
  - RO_02.pdf (diapos 5 à 15)
---

:::essentiel
Tout Programme Linéaire tombe dans **exactement un** de ces quatre cas :

| Cas | Ce qu’on voit sur le graphique |
|---|---|
| **1. Optimum unique** | La droite objectif quitte la région par **un seul sommet**. |
| **2. Infinité d’optimums** | La droite objectif est **parallèle** à un côté de la région : tout ce **segment** est optimal. |
| **3. Solution non bornée** | La région est **ouverte** dans le sens où $Z$ s’améliore : $Z$ peut croître (ou décroître) sans limite. |
| **4. Problème infaisable** | Les demi-plans n’ont **aucun point commun** : la région est vide. |

Les quatre exemples du cours gardent la même fonction objectif ou les mêmes contraintes, pour qu’on voie ce qui change.
:::

## Cas 1 · Optimum unique

$\max Z = 3x_1 + 2x_2$ sous $2x_1 + x_2 \le 9$, $x_1 + 2x_2 \le 9$ : l’optimum est le seul sommet $(3, 3)$, avec $Z^* = 15$ (leçon précédente).

## Cas 2 · Une infinité de solutions optimales

On garde les contraintes mais on prend $\max Z = 4x_1 + 2x_2$. La pente de la droite objectif vaut $-\frac{4}{2} = -2$, exactement celle de la contrainte $2x_1 + x_2 = 9$. En effet $4x_1 + 2x_2 = 2(2x_1 + x_2)$.

:::intuition
Faites glisser la droite : au lieu de toucher un seul point, elle se pose sur tout le côté de la région situé sur $2x_1 + x_2 = 9$.

```lp2d title="Infinité de solutions : max Z = 4x₁ + 2x₂"
{
  "xMax": 10, "yMax": 10,
  "constraints": [
    { "a": 2, "b": 1, "rhs": 9, "op": "<=", "label": "2x₁ + x₂ = 9 (parallèle à Z)", "labelT": 0.22, "labelDx": 58 },
    { "a": 1, "b": 2, "rhs": 9, "op": "<=", "label": "x₁ + 2x₂ = 9", "labelT": 0.65, "labelDy": -10 }
  ],
  "objective": { "c1": 4, "c2": 2, "sense": "max", "zOpt": 18, "zMin": 0, "zMax": 24, "label": "4x₁ + 2x₂" },
  "optimalSegment": [[3, 3], [4.5, 0]],
  "vertices": [
    { "x": 3, "y": 3, "label": "(3, 3) · Z* = 18", "optimal": true, "dx": 10, "dy": -8 },
    { "x": 4.5, "y": 0, "label": "(4,5 ; 0) · Z* = 18", "optimal": true, "dx": 8, "dy": -10 }
  ],
  "note": "Tout point λ(3, 3) + (1 − λ)(4,5 ; 0), λ ∈ [0, 1], est optimal avec Z* = 18."
}
```
:::

Aux deux extrémités du segment, $Z = 4 \cdot 3 + 2 \cdot 3 = 18$ et $Z = 4 \cdot 4{,}5 + 0 = 18$.

:::piege
La diapositive 13 du cours écrit le segment optimal $[(3, 3), (4{,}5;\ 3)]$. C’est une coquille : le point $(4{,}5;\ 3)$ ne respecte pas $2x_1 + x_2 \le 9$ (il donne $12$). Le segment optimal va de $(3, 3)$ à $(4{,}5;\ 0)$.
:::

## Cas 3 · Solution non bornée

$\max Z = 3x_1 + 2x_2$ sous $2x_1 + x_2 \ge 9$, $x_1 + 2x_2 \ge 9$, $x_1, x_2 \ge 0$ : les contraintes sont maintenant des $\ge$.

```lp2d title="Solution non bornée : les contraintes deviennent ≥"
{
  "xMax": 10, "yMax": 10, "unbounded": true,
  "constraints": [
    { "a": 2, "b": 1, "rhs": 9, "op": ">=", "label": "2x₁ + x₂ ≥ 9", "labelT": 0.2, "labelDx": 36 },
    { "a": 1, "b": 2, "rhs": 9, "op": ">=", "label": "x₁ + 2x₂ ≥ 9", "labelT": 0.72, "labelDy": 14 }
  ],
  "objective": { "c1": 3, "c2": 2, "sense": "max", "zOpt": 25, "zMin": 15, "zMax": 40, "label": "3x₁ + 2x₂" },
  "vertices": [ { "x": 3, "y": 3, "label": "(3, 3) Z = 15", "dx": -6, "dy": 15 } ],
  "note": "On peut pousser la droite indéfiniment vers le haut et la droite : il n’existe pas de maximum fini."
}
```

Pour toute solution réalisable, on en trouve une meilleure : il n’y a pas d’optimum.

## Cas 4 · Problème infaisable

$\max Z = 3x_1 + 2x_2$ sous $2x_1 + x_2 \le 4$, $x_1 + 2x_2 \ge 9$, $x_1, x_2 \ge 0$.

Avec $2x_1 + x_2 \le 4$ et $x_1, x_2 \ge 0$, on a au plus $x_2 = 4$ (pour $x_1 = 0$), et alors $x_1 + 2x_2 \le 8 < 9$. **Aucun point** ne satisfait les deux contraintes : la région est vide, il n’y a pas de solution.

:::piege[Région non bornée ≠ solution non bornée]
Une région **ouverte** peut très bien avoir un **optimum fini**. Tout dépend du sens dans lequel la droite objectif s’améliore : si elle s’améliore **vers** le côté fermé de la région, l’optimum existe. C’est le cas en **minimisation** d’un coût positif sur des contraintes $\ge$ (TD 2, exercice A.3).
:::

::::exercice[Quel cas ?]
Sans rien calculer d’autre, dites dans quel cas se trouve chaque problème ($x_1, x_2 \ge 0$ partout).

1. $\min Z = 3x_1 + 2x_2$ sous $2x_1 + x_2 \ge 9$, $x_1 + 2x_2 \ge 9$.
2. $\max Z = 2x_1 + 4x_2$ sous $2x_1 + x_2 \le 9$, $x_1 + 2x_2 \le 9$.

:::solution
1. **Optimum fini** malgré la région ouverte : on **minimise** un coût à coefficients positifs, la droite se déplace vers l’origine, donc vers le côté fermé de la région. On la voit s’arrêter au sommet $(3, 3)$, avec $Z^* = 15$ (les deux autres sommets, $(0, 9)$ et $(9, 0)$, donnent $18$ et $27$).
2. **Infinité d’optimums** : $2x_1 + 4x_2 = 2(x_1 + 2x_2)$ est parallèle à la contrainte $x_1 + 2x_2 = 9$. Tout le segment de $(0;\ 4{,}5)$ à $(3, 3)$ est optimal, avec $Z^* = 18$.
:::
::::

:::autoeval
1. La droite objectif est parallèle au côté optimal de la région. Combien y a-t-il de solutions optimales ?
   - [ ] Une seule
   - [x] Une infinité
   - [ ] Aucune

   > Tous les points du segment (le côté de la région) donnent la même valeur optimale.
2. Une région réalisable non bornée signifie-t-elle que le problème n’a pas d’optimum ?
   - [ ] Oui, toujours
   - [x] Non, cela dépend du sens dans lequel l’objectif s’améliore
   - [ ] Oui, sauf si le problème est une minimisation

   > Si la droite objectif s’améliore vers le côté fermé de la région, elle s’arrête sur un sommet : l’optimum est fini.
3. Pourquoi $2x_1 + x_2 \le 4$ et $x_1 + 2x_2 \ge 9$ (avec $x_1, x_2 \ge 0$) n’ont-elles aucune solution commune ?
   - [x] Sous la première contrainte, $x_1 + 2x_2$ vaut au plus $8$
   - [ ] Parce que les deux droites sont parallèles
   - [ ] Parce qu’une contrainte est $\le$ et l’autre $\ge$

   > Le plus grand $x_1 + 2x_2$ possible sous $2x_1 + x_2 \le 4$ est atteint en $(0, 4)$ et vaut $8$, qui est inférieur à $9$.
:::

```source title="Cours RO_02 · infinité, non borné, infaisable"
assets/ro/cours/ro02-p13-infinie.webp | Diapo 13 : infinité de solutions optimales (le segment va en fait jusqu’à (4,5 ; 0))
assets/ro/cours/ro02-p14-nonbornee.webp | Diapo 14 : solution non bornée
assets/ro/cours/ro02-p15-aucune.webp | Diapo 15 : région vide, aucune solution
```
