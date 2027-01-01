---
id: ch4-primal-dual
title: Du primal au dual
chapter: ch4
order: 1
updated: 2027-01-01
objectives:
  - Comprendre d’où vient le dual (la recherche de la meilleure borne)
  - Écrire le dual d’un PL en forme canonique
  - Écrire le dual dans le cas général (contraintes mixtes, variables négatives ou libres)
sources:
  - RO_05_dualite.pdf (diapos 2 à 12)
---

:::essentiel
À tout Programme Linéaire, appelé **primal** $(P)$, on associe un second PL, son **dual** $(D)$. La correspondance est mécanique :

- chaque **contrainte** $i$ du primal donne une **variable** $y_i$ du dual ;
- chaque **variable** $x_j$ du primal donne une **contrainte** $j$ du dual ;
- la matrice des contraintes est **transposée** ($A \to A^T$) ;
- les seconds membres $b$ et les coefficients de l’objectif $c$ **échangent leurs rôles** ;
- un $\max$ devient un $\min$, et inversement.

Pour un primal canonique $\max c^Tx$ sous $Ax \le b$, $x \ge 0$, le dual est $\min b^Ty$ sous $A^Ty \ge c$, $y \ge 0$.
:::

:::intuition
D’où vient le dual ? Multipliez chaque contrainte $\le$ du primal par un nombre $y_i \ge 0$ et additionnez. Si les coefficients obtenus devant chaque $x_j$ sont au moins égaux à ceux de l’objectif ($A^Ty \ge c$), alors la somme $b^Ty$ est une **borne supérieure** de $Z$ pour toute solution réalisable. Le dual cherche **la plus petite** de ces bornes : c’est un PL en $y$.
:::

:::exemple[L’exemple du cours en forme canonique]
$$
\begin{aligned}
&(P)\quad \max Z = 6x_1 + 5x_2 && (D)\quad \min w = 5y_1 + 12y_2\\
&\quad x_1 + x_2 \le 5 && \quad y_1 + 3y_2 \ge 6\\
&\quad 3x_1 + 2x_2 \le 12 && \quad y_1 + 2y_2 \ge 5\\
&\quad x_1, x_2 \ge 0 && \quad y_1, y_2 \ge 0
\end{aligned}
$$

Lisez le primal **en colonnes** : la colonne de $x_1$ est $(1, 3)$ avec le coefficient $6$ dans l’objectif, ce qui donne la contrainte duale $y_1 + 3y_2 \ge 6$. La colonne de $x_2$ donne $y_1 + 2y_2 \ge 5$. Les seconds membres $(5, 12)$ deviennent l’objectif du dual.
:::

## Le cas général

Quand le primal mélange des contraintes $\le$, $\ge$, $=$ et des variables de signes différents, on n’a **pas besoin** de le transformer d’abord. On lit ce tableau :

| Problème en $\max$ | | Problème en $\min$ |
|---|:---:|---|
| Contrainte $i$ de type $\le$ | $\leftrightarrow$ | Variable $y_i \ge 0$ |
| Contrainte $i$ de type $\ge$ | $\leftrightarrow$ | Variable $y_i \le 0$ |
| Contrainte $i$ de type $=$ | $\leftrightarrow$ | Variable $y_i$ libre |
| Variable $x_j \ge 0$ | $\leftrightarrow$ | Contrainte $j$ de type $\ge$ |
| Variable $x_j \le 0$ | $\leftrightarrow$ | Contrainte $j$ de type $\le$ |
| Variable $x_j$ libre | $\leftrightarrow$ | Contrainte $j$ de type $=$ |

Le cours présente ce tableau dans l’autre sens (primal en minimisation, lu de gauche à droite) ; c’est la même correspondance.

:::memo[Naturel ou inversé]
Dans un $\max$, la contrainte « naturelle » est $\le$ ; dans un $\min$, c’est $\ge$. Les variables naturelles sont $\ge 0$ dans les deux cas. **Naturel donne naturel, inversé donne inversé, égalité donne libre.**
:::

:::exemple[Exemple du cours, cas général]
$$
\begin{aligned}
&(P)\quad \max Z = 6x_1 + x_2 + 3x_3 && (D)\quad \min w = 10y_1 + 4y_2 + 2y_3\\
&\quad 8x_1 + x_2 \le 10 && \quad 8y_1 + 6y_3 \ge 6\\
&\quad x_2 + x_3 = 4 && \quad y_1 + y_2 - 2y_3 = 1\\
&\quad 6x_1 - 2x_2 + 4x_3 \ge 2 && \quad y_2 + 4y_3 \le 3\\
&\quad x_1 \ge 0,\ x_2 \text{ libre},\ x_3 \le 0 && \quad y_1 \ge 0,\ y_2 \text{ libre},\ y_3 \le 0
\end{aligned}
$$

Pas à pas : la contrainte $\le$ donne $y_1 \ge 0$, l’égalité donne $y_2$ libre, la contrainte $\ge$ (inversée dans un $\max$) donne $y_3 \le 0$. Puis $x_1 \ge 0$ donne une contrainte $\ge$, $x_2$ libre une égalité, $x_3 \le 0$ une contrainte $\le$.
:::

:::piege
Deux réflexes à ne pas avoir : transformer le primal avant de le dualiser (c’est inutile et source d’erreurs), et oublier de **transposer**. La contrainte duale $j$ se lit dans la **colonne** de $x_j$, pas dans la ligne $j$.
:::

::::exercice[Écrire un dual]
Écrivez le dual de
$$
\begin{aligned}
&\min Z = 2x_1 + 3x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 4x_1 + x_2 \ge 5 \\
  & 3x_1 + 2x_2 \ge 6 \\
  & x_1 + 2x_2 \ge 3 \\
  & x_1, x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$

:::solution
Trois contraintes $\ge$ (naturelles pour un $\min$) : trois variables $y_1, y_2, y_3 \ge 0$. Deux variables $\ge 0$ : deux contraintes $\le$ dans le $\max$.
$$
\begin{aligned}
&\max w = 5y_1 + 6y_2 + 3y_3 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 4y_1 + 3y_2 + y_3 \le 2 \\
  & y_1 + 2y_2 + 2y_3 \le 3 \\
  & y_1, y_2, y_3 \ge 0
\end{aligned}\right.
\end{aligned}
$$
C’est le dual de l’exercice 2 du TD 4.
:::
::::

:::autoeval
1. Le primal a 3 contraintes et 5 variables. Combien le dual a-t-il de variables et de contraintes ?
   - [ ] 5 variables et 3 contraintes
   - [x] 3 variables et 5 contraintes
   - [ ] 3 variables et 3 contraintes

   > Une variable duale par contrainte primale, une contrainte duale par variable primale.
2. Dans un primal en $\max$, la contrainte 2 est une égalité. Quel est le signe de $y_2$ ?
   - [ ] $y_2 \ge 0$
   - [ ] $y_2 \le 0$
   - [x] $y_2$ libre (sans restriction de signe)

   > Une égalité correspond toujours à une variable duale libre.
3. Dans un primal en $\max$, la variable $x_3$ est $\le 0$. La contrainte duale 3 est de type :
   - [x] $\le$
   - [ ] $\ge$
   - [ ] $=$

   > Variable inversée donne contrainte inversée : dans le $\min$, la contrainte naturelle est $\ge$, l’inversée est $\le$.
:::

```source title="Cours RO_05 · primal et dual"
assets/ro/cours/ro05-p07-primal-dual.webp | Diapo 7 : primal et dual en forme canonique
assets/ro/cours/ro05-p11-tableau-general.webp | Diapo 11 : le tableau de passage dans le cas général
```
