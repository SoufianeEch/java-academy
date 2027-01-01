---
id: ch2-forme-standard
title: Forme standard, sommets et solutions de base
chapter: ch2
order: 3
updated: 2027-01-01
objectives:
  - Mettre n’importe quel PL sous forme standard (écarts, excédents, variables de signe quelconque)
  - Calculer les solutions de base d’un système et reconnaître celles qui sont réalisables (SBR)
  - Relier chaque SBR à un sommet de la région réalisable
sources:
  - RO_03.pdf (diapos 3, 4, 10, 18)
---

:::essentiel
Le graphique s’arrête à 2 ou 3 variables. Pour aller au-delà (c’est le rôle du **Simplexe**), on écrit le PL sous **forme standard** :

1. tous les **seconds membres** sont positifs ou nuls, $b_i \ge 0$ ;
2. toutes les **variables** sont positives ou nulles, $x_j \ge 0$ ;
3. toutes les **contraintes** sont des **égalités**.

Une contrainte $\le$ devient une égalité en **ajoutant** une **variable d’écart** $e_i \ge 0$ (ce qui reste de la ressource). Une contrainte $\ge$ devient une égalité en **retranchant** une **variable d’excédent** $e_i \ge 0$ (ce qu’on a en trop).
:::

## Les règles de conversion

| Situation de départ | Transformation | Nouvelles variables |
|---|---|---|
| $a_1 x_1 + a_2 x_2 \le b$ | $a_1 x_1 + a_2 x_2 + e_i = b$ | $e_i \ge 0$ (écart) |
| $a_1 x_1 + a_2 x_2 \ge b$ | $a_1 x_1 + a_2 x_2 - e_i = b$ | $e_i \ge 0$ (excédent) |
| Second membre négatif | Multiplier la contrainte par $-1$ (le sens de l’inégalité s’inverse), puis ajouter l’écart ou l’excédent | |
| $x_k \le 0$ | Poser $x_k = -x'_k$ | $x'_k \ge 0$ |
| $x_k$ sans restriction de signe | Poser $x_k = x_k^+ - x_k^-$ | $x_k^+, x_k^- \ge 0$ |
| $\min Z$ | $\max Z' = -Z$, puis $Z^* = -Z'^*$ | |

:::exemple[Un PL avec toutes les difficultés (TD 2, B.4)]
$$
\begin{aligned}
&\max\; Z = 3x_1 + 2x_2 + 4x_3 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & x_1 + 2x_2 - x_3 \ge 6 \\
  & x_1 - x_2 \ge -8 \\
  & 2x_1 + x_2 + x_3 = 9 \\
  & x_1 \ge 0,\quad x_2 \le 0,\quad x_3 \text{ sans restriction de signe}
\end{aligned}\right.
\end{aligned}
$$

**Variables.** $x_2 \le 0$ : on pose $x_2 = -x'_2$ avec $x'_2 \ge 0$. $x_3$ est libre : $x_3 = x_3^+ - x_3^-$ avec $x_3^+, x_3^- \ge 0$.

**Contrainte 1** ($\ge$) : $x_1 - 2x'_2 - x_3^+ + x_3^- - e_1 = 6$.

**Contrainte 2** : le second membre $-8$ est négatif. On multiplie par $-1$ : $-x_1 + x_2 \le 8$, soit $-x_1 - x'_2 \le 8$, puis on ajoute l’écart : $-x_1 - x'_2 + e_2 = 8$.

**Contrainte 3** (déjà une égalité) : $2x_1 - x'_2 + x_3^+ - x_3^- = 9$.

**Objectif** : $\max Z = 3x_1 - 2x'_2 + 4x_3^+ - 4x_3^-$, toutes les variables $\ge 0$.

Le corrigé du TD ajoute aussi des variables **artificielles** $V_1$, $V_2$ aux contraintes 1 et 3 : elles ne font pas partie de la forme standard, elles servent à **démarrer le Simplexe** (méthode du Grand $M$, chapitre 3).
:::

## Géométrie et algèbre : le pont

:::definition[Convexité, points extrêmes, solutions de base]
- La région réalisable d’un PL est **convexe** : le segment entre deux de ses points reste dans la région.
- Un **point extrême** (un sommet) n’est au milieu d’aucun segment de la région.
- Dans un système standard $Ax = b$ à $m$ équations et $n$ variables ($n \ge m$), une **solution de base** s’obtient en mettant $n - m$ variables **hors base** à zéro et en résolvant le système pour les $m$ variables **de base**.
- Si toutes les variables de base sont $\ge 0$, c’est une **Solution de Base Réalisable (SBR)**.
:::

:::theoreme[Sommets et SBR]
Les **points extrêmes** de la région réalisable et les **Solutions de Base Réalisables** se correspondent **un à un**. Deux SBR sont **adjacentes** quand leurs bases ne diffèrent que d’**une** variable : elles sont reliées par une arête de la région.
:::

:::exemple[Exemple du cours : toutes les solutions de base]
$\max Z = 6x_1 + 8x_2$ sous $x_1 + 2x_2 \le 10$ et $2x_1 + x_2 \le 12$. Forme standard :
$$x_1 + 2x_2 + e_1 = 10, \qquad 2x_1 + x_2 + e_2 = 12.$$

Il y a $n = 4$ variables et $m = 2$ équations, donc au plus $\binom{4}{2} = 6$ façons de choisir les deux variables hors base :

| Hors base ($= 0$) | $(x_1, x_2, e_1, e_2)$ | SBR ? | Sommet |
|---|---|---|---|
| $x_1, x_2$ | $(0, 0, 10, 12)$ | oui | $O(0, 0)$ |
| $x_1, e_1$ | $(0, 5, 0, 7)$ | oui | $A(0, 5)$ |
| $x_1, e_2$ | $(0, 12, -14, 0)$ | non, $e_1 < 0$ | |
| $x_2, e_1$ | $(10, 0, 0, -8)$ | non, $e_2 < 0$ | |
| $x_2, e_2$ | $(6, 0, 4, 0)$ | oui | $C(6, 0)$ |
| $e_1, e_2$ | $(\frac{14}{3}, \frac{8}{3}, 0, 0)$ | oui | $B(\frac{14}{3}, \frac{8}{3})$ |

Quatre SBR, quatre sommets : la correspondance se vérifie. Les deux autres solutions de base violent une contrainte.
:::

:::piege
Une contrainte $\ge$ se traite en **retranchant** l’excédent ($-e_i$), pas en l’ajoutant. Et une variable libre demande **deux** variables positives $x^+ - x^-$ : en la remplaçant, changez le signe partout où $x^-$ apparaît (c’est l’erreur du corrigé officiel du TD 2, B.4, qui écrit $-x_3^+ - x_3^-$ au lieu de $-x_3^+ + x_3^-$).
:::

::::exercice[Mettre sous forme standard]
$$
\begin{aligned}
&\min\ Z = x_1 + x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + 4x_2 \ge 4 \\
  & x_1 + 7x_2 \ge 7 \\
  & x_1, x_2 \ge 0 \qquad \text{(TD 2, B.2)}
\end{aligned}\right.
\end{aligned}
$$

:::solution
Les deux contraintes sont des $\ge$ à second membre positif : on retranche un excédent à chacune.
$$
\begin{aligned}
& 2x_1 + 4x_2 - e_1 = 4 \\
& x_1 + 7x_2 - e_2 = 7 \\
& x_1, x_2, e_1, e_2 \ge 0
\end{aligned}
$$
Pour travailler en maximisation : $\max Z' = -x_1 - x_2$. Pour le Simplexe, le corrigé ajoute ensuite les artificielles $V_1$, $V_2$ : $2x_1 + 4x_2 - e_1 + V_1 = 4$ et $x_1 + 7x_2 - e_2 + V_2 = 7$.
:::
::::

:::autoeval
1. Comment transformer $3x_1 + x_2 \ge 5$ en égalité ?
   - [ ] $3x_1 + x_2 + e_1 = 5$
   - [x] $3x_1 + x_2 - e_1 = 5$, avec $e_1 \ge 0$
   - [ ] $3x_1 + x_2 = 5$

   > Pour une contrainte $\ge$, la variable d’excédent mesure le surplus : on la retranche.
2. Un système standard a $n = 5$ variables et $m = 3$ équations. Combien de variables sont hors base (à zéro) dans une solution de base ?
   - [ ] 3
   - [x] 2
   - [ ] 5

   > $n - m = 5 - 3 = 2$ variables hors base ; les $3$ autres sont obtenues en résolvant le système.
3. Une solution de base a une variable de base négative. C’est :
   - [ ] un sommet de la région réalisable
   - [x] un point hors de la région réalisable (pas une SBR)
   - [ ] l’optimum

   > Une SBR exige toutes les variables $\ge 0$ ; une variable négative signifie qu’une contrainte est violée.
:::

```source title="Cours RO_03 · forme standard, convexité, SBR"
assets/ro/cours/ro03-p03-standard.webp | Diapo 3 : les trois conditions de la forme standard
assets/ro/cours/ro03-p04-ecart.webp | Diapo 4 : variables d’écart et d’excédent
assets/ro/cours/ro03-p10-convexe.webp | Diapo 10 : convexité et points extrêmes
assets/ro/cours/ro03-p18-sbr.webp | Diapo 18 : correspondance entre SBR et points extrêmes
```
