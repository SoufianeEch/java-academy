---
id: ch2-resolution-graphique
title: Résoudre un PL graphiquement
chapter: ch2
order: 1
updated: 2027-01-01
objectives:
  - Tracer la région réalisable d’un PL à deux variables
  - Trouver l’optimum en déplaçant la droite de la fonction objectif
  - Vérifier le résultat en calculant la valeur de Z à chaque sommet
sources:
  - RO_02.pdf (diapos 2 à 12)
---

:::essentiel
La méthode graphique ne fonctionne que pour **2 variables** (3 au plus, dans l’espace). Elle se fait en **deux étapes** :

1. **Trouver la région réalisable** avec les seules contraintes. Chaque contrainte $a x_1 + b x_2 \le c$ est un **demi-plan** limité par la droite $a x_1 + b x_2 = c$ ; un point test (souvent l’origine) dit quel côté garder. La région réalisable est l’**intersection** de tous les demi-plans.
2. **Trouver l’optimum avec la fonction objectif.** On trace une droite $Z = c_1 x_1 + c_2 x_2$ qui coupe la région, puis on la **déplace parallèlement** dans le sens qui augmente $Z$ (maximisation) ou le diminue (minimisation). Le **dernier point de contact** avec la région est la solution optimale.
:::

## Tracer un demi-plan

Pour la contrainte $2x_1 + x_2 \le 9$ :

- la droite $2x_1 + x_2 = 9$ passe par $(0, 9)$ (pour $x_1 = 0$) et $(4{,}5;\ 0)$ (pour $x_2 = 0$) ;
- l’origine vérifie $2 \cdot 0 + 0 = 0 \le 9$ : elle est réalisable, donc on garde le demi-plan **sous** la droite.

## L’exemple fil rouge : l’usine

$$
\begin{aligned}
&\max\; Z = 3x_1 + 2x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + x_2 \le 9 \\
  & x_1 + 2x_2 \le 9 \\
  & x_1,\ x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$

La droite objectif $3x_1 + 2x_2 = Z$ s’écrit $x_2 = \frac{Z}{2} - \frac{3}{2}x_1$ : sa **pente** est $s = -\frac{3}{2}$. Augmenter $x_1$ ou $x_2$ augmente $Z$, donc on pousse la droite vers le haut et la droite.

:::intuition
Déplacez le curseur : la droite en pointillés garde la même pente et glisse parallèlement à elle-même. Elle quitte la région réalisable (en bleu) au sommet $(3, 3)$.

```lp2d title="Résolution graphique : max Z = 3x₁ + 2x₂"
{
  "xMax": 10, "yMax": 10, "xLabel": "x₁", "yLabel": "x₂",
  "constraints": [
    { "a": 2, "b": 1, "rhs": 9, "op": "<=", "label": "2x₁ + x₂ = 9", "labelT": 0.28, "labelDx": 34 },
    { "a": 1, "b": 2, "rhs": 9, "op": "<=", "label": "x₁ + 2x₂ = 9", "labelT": 0.65, "labelDy": -10 }
  ],
  "objective": { "c1": 3, "c2": 2, "sense": "max", "zOpt": 15, "zMin": 0, "zMax": 22, "label": "3x₁ + 2x₂" },
  "vertices": [
    { "x": 0, "y": 0, "label": "(0, 0) Z = 0", "dx": 8, "dy": -8 },
    { "x": 4.5, "y": 0, "label": "(4,5 ; 0) Z = 13,5", "dx": 6, "dy": -10 },
    { "x": 0, "y": 4.5, "label": "(0 ; 4,5) Z = 9", "dx": 10, "dy": 4 },
    { "x": 3, "y": 3, "label": "Optimum (3, 3) · Z* = 15", "optimal": true, "dx": 12, "dy": -8 }
  ],
  "note": "La droite de pente −3/2 quitte la région au sommet (3, 3), intersection de 2x₁ + x₂ = 9 et x₁ + 2x₂ = 9."
}
```
:::

:::exemple[Vérifier par le calcul des sommets]
L’optimum est toujours atteint en un **sommet** de la région. On peut donc vérifier en calculant $Z$ à chaque sommet :

| Sommet | Droites qui se coupent | $(x_1, x_2)$ | $Z = 3x_1 + 2x_2$ |
|---|---|---:|---:|
| $O$ | $x_1 = 0$ et $x_2 = 0$ | $(0, 0)$ | $0$ |
| $A$ | $x_1 = 0$ et $x_1 + 2x_2 = 9$ | $(0;\ 4{,}5)$ | $9$ |
| $B$ | $x_2 = 0$ et $2x_1 + x_2 = 9$ | $(4{,}5;\ 0)$ | $13{,}5$ |
| $C$ | $2x_1 + x_2 = 9$ et $x_1 + 2x_2 = 9$ | $(3, 3)$ | $\mathbf{15}$ |

Pour $C$ : de la première équation, $x_2 = 9 - 2x_1$ ; dans la seconde, $x_1 + 18 - 4x_1 = 9$, d’où $x_1 = 3$ et $x_2 = 3$.

La solution optimale est $x_1^* = 3$, $x_2^* = 3$ avec $Z^* = 15$.
:::

:::piege
Le sens du déplacement dépend du signe des coefficients, pas seulement de « max » ou « min ». Demandez-vous : **si $x_1$ ou $x_2$ augmente, que devient $Z$ ?** Avec $\max Z = -2x_1 - x_2$, par exemple, augmenter les variables **diminue** $Z$ : on pousse la droite vers l’origine (voir le TD 2).
:::

::::exercice[À vous de tracer]
Résolvez graphiquement
$$
\begin{aligned}
&\max\ Z = 3x_1 + 2x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + x_2 \le 9 \\
  & x_1 + 2x_2 \ge 9 \\
  & x_1, x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$
C’est l’exemple du cours où la seconde contrainte change de sens.

:::solution
La contrainte $x_1 + 2x_2 \ge 9$ garde cette fois le côté **au-dessus** de sa droite (l’origine ne la vérifie pas). La région réalisable est le triangle de sommets $(0;\ 4{,}5)$, $(0, 9)$ et $(3, 3)$ : elle est **bornée**.

| Sommet | $Z = 3x_1 + 2x_2$ |
|---|---:|
| $(0;\ 4{,}5)$ | $9$ |
| $(0, 9)$ | $18$ |
| $(3, 3)$ | $15$ |

Le maximum vaut $Z^* = 18$ en $(0, 9)$.
:::
::::

:::autoeval
1. Quelle est la pente de la droite objectif de $Z = 3x_1 + 2x_2$ ?
   - [ ] $\frac{3}{2}$
   - [x] $-\frac{3}{2}$
   - [ ] $-\frac{2}{3}$

   > $x_2 = \frac{Z}{2} - \frac{3}{2}x_1$ : la pente vaut $-c_1/c_2 = -3/2$.
2. Pour savoir quel côté de la droite $2x_1 + x_2 = 9$ garder, on :
   - [x] teste un point, par exemple l’origine, dans l’inégalité
   - [ ] garde toujours le côté qui contient l’axe des abscisses
   - [ ] garde le côté où la fonction objectif est la plus grande

   > L’origine vérifie $0 \le 9$ : le demi-plan qui la contient (sous la droite) est réalisable.
3. Pourquoi suffit-il de calculer $Z$ aux sommets ?
   - [ ] Parce que la région réalisable est toujours un triangle
   - [x] Parce que l’optimum d’un PL, quand il existe, est atteint en un sommet de la région
   - [ ] Parce que les sommets sont des points entiers

   > La droite objectif quitte la région par un sommet (ou par une arête entière, qui contient deux sommets).
:::

```source title="Cours RO_02 · demi-plan, région bornée, optimum unique"
assets/ro/cours/ro02-p04-demiplan.webp | Diapo 4 : le demi-plan réalisable de 2x + y ≤ 9
assets/ro/cours/ro02-p05-bornee.webp | Diapo 5 : une région réalisable bornée
assets/ro/cours/ro02-p11-unique.webp | Diapo 11 : pente de la droite objectif et tracé
```
