---
id: ch4-theoremes-economie
title: Théorèmes de dualité et sens économique
chapter: ch4
order: 2
updated: 2027-01-01
objectives:
  - Énoncer la dualité faible et la dualité forte
  - Savoir ce que devient le dual quand le primal est non borné ou infaisable
  - Interpréter le dual comme un problème de prix des ressources
sources:
  - RO_05_dualite.pdf (diapos 13 à 20)
---

:::essentiel
Soit un primal $(P)$ en $\max$ et son dual $(D)$ en $\min$.

- **Dualité faible.** Pour toute solution réalisable $X$ de $(P)$ et toute solution réalisable $Y$ de $(D)$ : $\;Z(X) \le w(Y)$. Conséquence : si l’on trouve $X$ et $Y$ réalisables avec $Z(X) = w(Y)$, **les deux sont optimales**.
- **Dualité forte.** Si l’un des deux problèmes a une solution optimale finie, l’autre aussi, et $\;Z^* = w^*$.
- **Cas dégénérés.** Si l’un des deux problèmes est **non borné**, l’autre n’a **aucune solution réalisable**.
:::

:::intuition
Toute solution du dual donne une borne supérieure de $Z$ (c’est ainsi qu’on l’a construit). Le maximum du primal et le minimum du dual se rejoignent exactement : entre les valeurs du primal (par en dessous) et celles du dual (par au-dessus), il n’y a pas d’écart à l’optimum.
:::

## Les combinaisons possibles

| $(P)$ \ $(D)$ | Optimum fini | Non borné | Infaisable |
|---|:---:|:---:|:---:|
| **Optimum fini** | possible, $Z^* = w^*$ | impossible | impossible |
| **Non borné** | impossible | impossible | possible |
| **Infaisable** | impossible | possible | possible |

:::piege
« L’un non borné implique l’autre infaisable » ne se renverse pas : si un problème est **infaisable**, l’autre peut être non borné **ou** infaisable lui aussi (les deux cases du bas à droite du tableau).
:::

## Lecture économique : le producteur et l’acheteur

L’exemple du cours : une exploitation agricole veut planter trois fruits $A$, $B$, $C$. Elle dispose de **340 ha** de terrain, **2 400 h** de travail et **560 h** de machine.

| Par hectare | Fruit $A$ | Fruit $B$ | Fruit $C$ | Disponible |
|---|---:|---:|---:|---:|
| Terrain (ha) | $1$ | $1$ | $1$ | $340$ |
| Travail (h) | $2$ | $3$ | $1$ | $2\,400$ |
| Machine (h) | $1$ | $2$ | $3$ | $560$ |
| Profit | $1\,100$ | $1\,400$ | $1\,500$ | |

**Le producteur (primal)** choisit les surfaces qui maximisent son profit :
$$
\begin{aligned}
&\max z = 1100x_A + 1400x_B + 1500x_C \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & x_A + x_B + x_C \le 340 \\
  & 2x_A + 3x_B + x_C \le 2400 \\
  & x_A + 2x_B + 3x_C \le 560
\end{aligned}\right.
\end{aligned}
$$

**Un acheteur (dual)** veut racheter les ressources de l’exploitation. Il propose un prix $y_1$ par hectare, $y_2$ par heure de travail, $y_3$ par heure de machine, et cherche à payer le moins possible :
$$\min w = 340y_1 + 2400y_2 + 560y_3.$$
Pour que l’exploitation accepte, chaque offre doit valoir au moins ce qu’elle gagnerait en plantant elle-même. Pour le fruit $A$, qui utilise 1 ha, 2 h de travail et 1 h de machine : $y_1 + 2y_2 + y_3 \ge 1100$. De même $y_1 + 3y_2 + 2y_3 \ge 1400$ pour $B$ et $y_1 + y_2 + 3y_3 \ge 1500$ pour $C$.

Le problème de l’acheteur est exactement le **dual** de celui du producteur. La dualité forte dit que l’accord se fait au prix où **le coût minimal de l’acheteur égale le profit maximal du producteur**, $z^* = w^*$. À un programme optimal d’**allocation** des ressources correspond un programme optimal de **tarification** de ces ressources.

:::definition[Prix dual (prix marginal)]
La valeur optimale $y_i^*$ mesure ce que rapporterait **une unité de plus** de la ressource $i$. Une ressource qui n’est pas entièrement utilisée (son écart est $> 0$) ne vaut rien à la marge : son prix dual est $y_i^* = 0$. C’est exactement ce que dit le théorème des écarts complémentaires (leçon suivante).
:::

::::exercice[Vérifier l’optimalité par la dualité faible]
Dans l’exemple canonique du cours, $(P)$ : $\max 6x_1 + 5x_2$ sous $x_1 + x_2 \le 5$, $3x_1 + 2x_2 \le 12$. On propose $X = (2, 3)$ et $Y = (3, 1)$ pour le dual $\min 5y_1 + 12y_2$ sous $y_1 + 3y_2 \ge 6$, $y_1 + 2y_2 \ge 5$. Que peut-on conclure ?

:::solution
$X$ est réalisable : $2 + 3 = 5 \le 5$ et $6 + 6 = 12 \le 12$. $Y$ est réalisable : $3 + 3 = 6 \ge 6$, $3 + 2 = 5 \ge 5$, $y \ge 0$.

$Z(X) = 12 + 15 = 27$ et $w(Y) = 15 + 12 = 27$. Les deux valeurs sont égales : par la dualité faible, **$X$ et $Y$ sont optimales**, sans avoir lancé le Simplexe.
:::
::::

:::autoeval
1. $X$ est réalisable pour le primal ($\max$) avec $Z(X) = 40$, et $Y$ réalisable pour le dual avec $w(Y) = 45$. Que peut-on dire de $Z^*$ ?
   - [x] $40 \le Z^* \le 45$
   - [ ] $Z^* = 45$
   - [ ] $Z^* = 40$

   > $Z^*$ est au moins la valeur d’une solution réalisable du primal, et au plus la valeur de toute solution réalisable du dual.
2. Le primal est non borné. Que sait-on du dual ?
   - [ ] Il est non borné aussi
   - [x] Il n’a aucune solution réalisable
   - [ ] Il a un optimum fini

   > Une solution réalisable du dual bornerait $Z$ ; s’il n’y a pas de borne, il n’y a pas de solution duale.
3. À l’optimum, une ressource n’est pas entièrement utilisée. Que vaut son prix dual ?
   - [x] 0
   - [ ] Le profit total divisé par la quantité de ressource
   - [ ] On ne peut pas savoir

   > Une unité de plus d’une ressource déjà en excès ne rapporte rien.
:::

```source title="Cours RO_05 · théorèmes et interprétation économique"
assets/ro/cours/ro05-p13-theoremes.webp | Diapo 13 : dualité faible et forte
assets/ro/cours/ro05-p20-economie.webp | Diapo 20 : allocation (primal) et tarification (dual)
```
