---
id: ch4-ecarts-complementaires
title: Le théorème des écarts complémentaires
chapter: ch4
order: 3
updated: 2027-01-01
objectives:
  - Énoncer le théorème des écarts complémentaires
  - Déduire la solution du primal à partir de celle du dual, et inversement
  - Tester si une solution proposée est optimale, sans Simplexe
  - Résoudre un PL à contraintes ≥ en passant par son dual
sources:
  - RO_05_dualite.pdf (diapos 21 à 26)
---

:::theoreme[Écarts complémentaires]
Soit $X = (x_1, \dots, x_n)$ une solution réalisable du primal, de variables d’écart $s_1, \dots, s_m$, et $Y = (y_1, \dots, y_m)$ une solution réalisable du dual, de variables d’écart $e_1, \dots, e_n$.

$X$ et $Y$ sont **optimales** si et seulement si

$$
s_i\, y_i = 0 \quad (i = 1, \dots, m) \qquad\text{et}\qquad e_j\, x_j = 0 \quad (j = 1, \dots, n)
$$
:::

:::essentiel
En pratique, on lit le théorème dans les deux sens :

- une contrainte **pas saturée** ($s_i > 0$) a un prix dual **nul** : $y_i = 0$ ;
- une variable primale **positive** ($x_j > 0$) a sa contrainte duale **saturée** : $e_j = 0$.

Connaître la solution de l’un des deux problèmes donne donc un **petit système d’équations** pour l’autre.
:::

::::exemple[Du dual au primal (exemple du cours)]
$$
\begin{aligned}
&(P)\quad \max z = 60x_1 + 30x_2 + 20x_3 && (D)\quad \min w = 48y_1 + 20y_2 + 8y_3\\
&\quad 8x_1 + 6x_2 + x_3 \le 48 && \quad 8y_1 + 4y_2 + 2y_3 \ge 60\\
&\quad 4x_1 + 2x_2 + 1{,}5x_3 \le 20 && \quad 6y_1 + 2y_2 + 1{,}5y_3 \ge 30\\
&\quad 2x_1 + 1{,}5x_2 + 0{,}5x_3 \le 8 && \quad y_1 + 1{,}5y_2 + 0{,}5y_3 \ge 20
\end{aligned}
$$

On connaît la solution optimale du dual : $y = (0, 10, 10)$, avec les écarts $e = (0, 5, 0)$ et $w^* = 280$.

- $y_2 > 0$ et $y_3 > 0$, donc $s_2 = s_3 = 0$ : les contraintes 2 et 3 du primal sont saturées.
- $e_2 = 5 > 0$, donc $x_2 = 0$.

Il reste deux équations :

$$
\left\{\begin{aligned}
& 4x_1 + 1{,}5x_3 = 20\\
& 2x_1 + 0{,}5x_3 = 8
\end{aligned}\right.
$$

En multipliant la seconde par 3, on obtient $6x_1 + 1{,}5x_3 = 24$, d’où $2x_1 = 4$, $x_1 = 2$ puis $x_3 = 8$. Enfin $s_1 = 48 - 16 - 8 = 24$.

Solution du primal : $x = (2, 0, 8)$ et $z^* = 120 + 160 = 280 = w^*$.

:::piege[Deux coquilles dans les diapositives]
Les diapositives 22 et 23 écrivent « $\le 48$ » pour la troisième contrainte du primal. Le second membre vaut en fait $8$ : l’objectif du dual ($8y_3$) et la solution ($2 \cdot 2 + 0{,}5 \cdot 8 = 8$) le montrent. La diapositive 23 conclut aussi $x_3 = 24$ au lieu de $x_3 = 8$, valeur que donne correctement la diapositive 22.
:::
::::

## Tester une solution proposée

Méthode, sans lancer le Simplexe :

1. vérifier que la solution $\tilde X$ est **réalisable** et calculer ses écarts $s_i$ ;
2. en déduire : $s_i > 0 \Rightarrow y_i = 0$, et $\tilde x_j > 0 \Rightarrow e_j = 0$ ;
3. résoudre le système obtenu en $y$ ;
4. si la solution $Y$ est **réalisable pour le dual** (en particulier $y_i \ge 0$), $\tilde X$ est optimale ; s’il y a une contradiction ou un $y_i < 0$, elle ne l’est pas.

C’est l’exercice 3 du TD 4, corrigé en détail.

## Résoudre un PL par son dual

Un $\min$ avec beaucoup de contraintes $\ge$ demande une variable artificielle par contrainte au Grand $M$. Son dual, lui, n’a que des contraintes $\le$ : un Simplexe ordinaire suffit.

::::exemple[Exercice du cours]
$$
\begin{aligned}
&(P)\quad \min Z = 2x_1 + 3x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 5x_1 + 10x_2 \ge 90 \\
  & 4x_1 + 3x_2 \ge 48 \\
  & x_1 \ge 3 \\
  & x_1, x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$

Son dual :

$$
\begin{aligned}
&(D)\quad \max w = 90y_1 + 48y_2 + 3y_3 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 5y_1 + 4y_2 + y_3 \le 2 \\
  & 10y_1 + 3y_2 \le 3 \\
  & y_1, y_2, y_3 \ge 0
\end{aligned}\right.
\end{aligned}
$$

:::simplex[Tableau optimal du dual]
| Base | $y_1$ | $y_2$ | $y_3$ | $e_1$ | $e_2$ | [rhs]$C$ |
|---|---:|---:|---:|---:|---:|---:|
| $y_2$ | $0$ | $1$ | $2/5$ | $2/5$ | $-1/5$ | [ok]$1/5$ |
| $y_1$ | $1$ | $0$ | $-3/25$ | $-3/25$ | $4/25$ | [ok]$6/25$ |
| [obj]$-w$ | $0$ | $0$ | $-27/5$ | $-42/5$ | $-24/5$ | $-156/5$ |
:::

Solution du dual : $y^* = (\frac{6}{25}, \frac{1}{5}, 0)$ et $w^* = \frac{156}{5} = 31{,}2$. La diapositive 25 écrit $1/25$ sous $e_2$ dans la ligne $y_1$ ; la valeur exacte est $4/25$ (elle ne change pas la solution).

**Retour au primal.** $y_1 > 0$ et $y_2 > 0$, donc les deux premières contraintes sont saturées :

$$
\left\{\begin{aligned}
& 5x_1 + 10x_2 = 90\\
& 4x_1 + 3x_2 = 48
\end{aligned}\right.
\quad\Longrightarrow\quad x_1^* = \tfrac{42}{5} = 8{,}4,\qquad x_2^* = \tfrac{24}{5} = 4{,}8
$$

Et $y_3 = 0$ laisse la troisième contrainte libre : $s_3 = x_1^* - 3 = \frac{27}{5}$. Vérification : $Z^* = 2 \cdot 8{,}4 + 3 \cdot 4{,}8 = 31{,}2 = w^*$.

La ligne $-w$ du tableau final contient d’ailleurs, en valeur absolue, la solution du primal : $42/5$ sous $e_1$, $24/5$ sous $e_2$, et l’écart $27/5$ sous $y_3$.
::::

:::piege
Le théorème ne s’applique qu’à des solutions **réalisables**. Avant de l’utiliser pour tester une solution, vérifiez toujours qu’elle respecte **toutes** les contraintes du primal.
:::

::::exercice[Tester une solution]
Soit le PL suivant. La solution $\tilde X = (3, 1)$ est-elle optimale ?

$$
\begin{aligned}
&\min Z = 2x_1 + 3x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + x_2 \ge 3 \\
  & 2x_1 - x_2 \ge 5 \\
  & x_1 + 4x_2 \ge 6 \\
  & x_1, x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$

:::solution
Dual : $\max w = 3y_1 + 5y_2 + 6y_3$ sous $2y_1 + 2y_2 + y_3 \le 2$ et $y_1 - y_2 + 4y_3 \le 3$.

$\tilde X$ est réalisable, avec les écarts $s_1 = 4$, $s_2 = 0$ et $s_3 = 1$. Donc $y_1 = y_3 = 0$ ; et comme $\tilde x_1, \tilde x_2 > 0$, on a $e_1 = e_2 = 0$.

Le dual devient $2y_2 = 2$, donc $y_2 = 1$, **et** $-y_2 = 3$, donc $y_2 = -3$ : contradiction. **$\tilde X = (3, 1)$ n’est pas optimale.** Le TD 4 montre que $(\frac{26}{9}, \frac{7}{9})$, elle, l’est.
:::
::::

:::autoeval
1. À l’optimum, la contrainte 2 du primal a un écart $s_2 = 3$. Que vaut $y_2$ ?
   - [x] $y_2 = 0$
   - [ ] $y_2 = 3$
   - [ ] On ne peut pas savoir

   > $s_2\, y_2 = 0$ et $s_2 > 0$ imposent $y_2 = 0$.
2. À l’optimum, $x_1 = 4$. Que sait-on de la contrainte duale 1 ?
   - [ ] Elle a un écart positif
   - [x] Elle est saturée : $e_1 = 0$
   - [ ] Elle disparaît

   > $e_1\, x_1 = 0$ et $x_1 > 0$ imposent $e_1 = 0$.
3. En testant une solution, le système en $y$ donne $y_2 = -1$. Conclusion ?
   - [ ] La solution est optimale
   - [x] La solution n’est pas optimale
   - [ ] Le dual est non borné

   > Le $Y$ associé n’est pas réalisable pour le dual ($y_2 < 0$) : les conditions d’optimalité ne peuvent pas être remplies.
:::

```source title="Cours RO_05 · écarts complémentaires"
assets/ro/cours/ro05-p21-ecarts.webp | Diapo 21 : le théorème des écarts complémentaires
assets/ro/cours/ro05-p25-exo-dual.webp | Diapo 25 : dernier tableau du dual et retour au primal
```
