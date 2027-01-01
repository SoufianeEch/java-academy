---
id: ch3-simplexe-tableau
title: L’algorithme du Simplexe en tableau
chapter: ch3
order: 1
updated: 2027-01-01
objectives:
  - Construire le tableau initial du Simplexe à partir de la forme standard
  - Choisir la variable entrante et la variable sortante avec les deux critères de Dantzig
  - Effectuer un pivotage et lire la solution optimale dans le tableau final
sources:
  - RO_03.pdf (diapos 23 à 35)
---

:::essentiel
Le **Simplexe** part d’une solution de base réalisable (en général l’origine : $x_j = 0$, $e_i = b_i$) et passe **de sommet en sommet adjacent**, en améliorant $Z$ à chaque pas, jusqu’à l’optimum. On écrit l’objectif sous la forme $-Z + c_1x_1 + \dots + c_nx_n = 0$ : c’est la **ligne $-Z$** du tableau.

À chaque itération :

1. **Test d’optimalité.** Si tous les coefficients de la ligne $-Z$ sont $\le 0$, la solution est **optimale** : on s’arrête.
2. **Premier critère de Dantzig, variable entrante.** La variable hors base au **plus grand coefficient positif** dans la ligne $-Z$ entre : c’est la **colonne pivot**.
3. **Second critère de Dantzig, variable sortante.** Pour chaque ligne où le coefficient de la colonne pivot est **strictement positif**, on calcule $\theta_i = \dfrac{b_i}{a_{ij}}$. La ligne au **plus petit** $\theta_i$ sort : c’est la **ligne pivot**.
4. **Pivotage.** On divise la ligne pivot par le **pivot** $p$, puis on annule la colonne pivot dans toutes les autres lignes (ligne $-Z$ comprise) : $L_k \leftarrow L_k - a_{kj}\, L_{\text{pivot}}$.
:::

## Déroulé complet sur l’exemple du cours

$$
\begin{aligned}
&\max Z = 3x_1 + 2x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + x_2 + e_1 = 9 \\
  & x_1 + 2x_2 + e_2 = 9 \\
  & x_1, x_2, e_1, e_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$

:::simplex[Itération 0 · SBR initiale (0, 0, 9, 9), Z = 0]
| Base | [enter]$x_1$ | $x_2$ | $e_1$ | $e_2$ | [rhs]$C$ | [ratio]$\theta_i$ |
|---|---:|---:|---:|---:|---:|---:|
| [leave]$e_1$ | [pivot]$2$ | $1$ | $1$ | $0$ | $9$ | [min]$9/2$ |
| $e_2$ | $1$ | $2$ | $0$ | $1$ | $9$ | $9$ |
| [obj]$-Z$ | $3$ | $2$ | $0$ | $0$ | $0$ | |

$x_1$ a le plus grand coefficient ($3$) : elle entre. Le plus petit rapport est $9/2$ : $e_1$ sort, le pivot vaut $2$.

Pivotage : $L_1 \leftarrow \frac{1}{2}L_1$, puis $L_2 \leftarrow L_2 - L_1$ et $L_{-Z} \leftarrow L_{-Z} - 3L_1$.
:::

:::simplex[Itération 1 · SBR (9/2, 0, 0, 9/2), Z = 27/2]
| Base | $x_1$ | [enter]$x_2$ | $e_1$ | $e_2$ | [rhs]$C$ | [ratio]$\theta_i$ |
|---|---:|---:|---:|---:|---:|---:|
| $x_1$ | $1$ | $1/2$ | $1/2$ | $0$ | $9/2$ | $9$ |
| [leave]$e_2$ | $0$ | [pivot]$3/2$ | $-1/2$ | $1$ | $9/2$ | [min]$3$ |
| [obj]$-Z$ | $0$ | $1/2$ | $-3/2$ | $0$ | $-27/2$ | |

Seul $x_2$ a encore un coefficient positif ($1/2$) : elle entre. Rapports : $\frac{9/2}{1/2} = 9$ et $\frac{9/2}{3/2} = 3$, donc $e_2$ sort, pivot $3/2$.

Pivotage : $L_2 \leftarrow \frac{2}{3}L_2$, puis $L_1 \leftarrow L_1 - \frac{1}{2}L_2$ et $L_{-Z} \leftarrow L_{-Z} - \frac{1}{2}L_2$.
:::

:::simplex[Itération 2 · tableau optimal]
| Base | $x_1$ | $x_2$ | $e_1$ | $e_2$ | [rhs]$C$ |
|---|---:|---:|---:|---:|---:|
| $x_1$ | $1$ | $0$ | $2/3$ | $-1/3$ | [ok]$3$ |
| $x_2$ | $0$ | $1$ | $-1/3$ | $2/3$ | [ok]$3$ |
| [obj]$-Z$ | $0$ | $0$ | $-4/3$ | $-1/3$ | $-15$ |

Tous les coefficients de la ligne $-Z$ sont $\le 0$ : c’est l’optimum.
:::

**Lecture.** Les variables de base valent la colonne $C$ : $x_1^* = 3$, $x_2^* = 3$. Les variables hors base valent $0$ : $e_1 = e_2 = 0$ (les deux ressources sont entièrement utilisées). La case en bas à droite vaut $-Z$, donc $Z^* = 15$. C’est bien le sommet $(3, 3)$ trouvé graphiquement au chapitre 2 : le Simplexe a suivi le chemin $(0, 0) \to (4{,}5;\ 0) \to (3, 3)$.

:::piege
Deux erreurs classiques :

- **Le signe de $Z^*$.** Avec la convention $-Z + c^Tx = 0$, la case en bas à droite contient $-Z$ : $-15$ signifie $Z^* = 15$.
- **Les rapports.** On ne calcule $\theta_i$ que pour les lignes où le coefficient de la colonne pivot est **strictement positif**. Un coefficient nul ou négatif : on ignore la ligne.
:::

:::::exercice[Simplexe à trois variables (TD 3, exercice 1)]
$$
\begin{aligned}
&\max Z = 2x_1 - x_2 + 2x_3 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + x_2 \le 10 \\
  & x_1 + 2x_2 - 2x_3 \le 20 \\
  & x_2 + 2x_3 \le 5 \\
  & x_j \ge 0
\end{aligned}\right.
\end{aligned}
$$

Faites les itérations jusqu’au tableau optimal. ($x_1$ et $x_3$ ont le même coefficient au départ : prenez $x_1$.)

::::solution
**Itération 1.** $x_1$ entre. Rapports : $10/2 = 5$, $20/1 = 20$, la ligne $e_3$ est ignorée (coefficient $0$). $e_1$ sort, pivot $2$. Nouvelle ligne $-Z$ : $(0, -2, 2, -1, 0, 0 \mid -10)$.

**Itération 2.** $x_3$ entre (coefficient $2$). Seule la ligne $e_3$ a un coefficient positif dans cette colonne : $e_3$ sort, pivot $2$.

:::simplex[Tableau optimal]
| Base | $x_1$ | $x_2$ | $x_3$ | $e_1$ | $e_2$ | $e_3$ | [rhs]$C$ |
|---|---:|---:|---:|---:|---:|---:|---:|
| $x_1$ | $1$ | $1/2$ | $0$ | $1/2$ | $0$ | $0$ | [ok]$5$ |
| $e_2$ | $0$ | $5/2$ | $0$ | $-1/2$ | $1$ | $1$ | $20$ |
| $x_3$ | $0$ | $1/2$ | $1$ | $0$ | $0$ | $1/2$ | [ok]$5/2$ |
| [obj]$-Z$ | $0$ | $-3$ | $0$ | $-1$ | $0$ | $-1$ | $-15$ |
:::

Solution : $x_1^* = 5$, $x_2^* = 0$, $x_3^* = 5/2$, $Z^* = 2 \cdot 5 - 0 + 2 \cdot \frac{5}{2} = 15$.
::::
:::::

:::autoeval
1. Dans la ligne $-Z$ on lit les coefficients $(4,\ -1,\ 6,\ 0)$ pour $(x_1, x_2, x_3, e_1)$. Quelle variable entre ?
   - [ ] $x_1$
   - [x] $x_3$
   - [ ] $e_1$

   > Premier critère de Dantzig : le plus grand coefficient **positif** de la ligne $-Z$, ici $6$.
2. Colonne pivot : coefficients $(2,\ -1,\ 4)$, seconds membres $(8,\ 3,\ 12)$. Quelle ligne sort ?
   - [ ] La ligne 2, car $3$ est le plus petit second membre
   - [x] La ligne 3, rapport $12/4 = 3$
   - [ ] La ligne 1, rapport $8/2 = 4$

   > La ligne 2 est ignorée (coefficient négatif). Entre $8/2 = 4$ et $12/4 = 3$, le plus petit rapport est $3$.
3. La case en bas à droite du tableau optimal vaut $-24$. Que vaut $Z^*$ ?
   - [ ] $-24$
   - [x] $24$

   > La ligne du bas représente $-Z$ : $-Z = -24$, donc $Z^* = 24$.
:::

```source title="Cours RO_03 · critères de Dantzig et tableaux"
assets/ro/cours/ro03-p26-dantzig1.webp | Diapo 26 : premier critère de Dantzig (variable entrante)
assets/ro/cours/ro03-p27-dantzig2.webp | Diapo 27 : second critère de Dantzig (variable sortante)
assets/ro/cours/ro03-p30-tableau1.webp | Diapo 30 : tableau, itération 1
assets/ro/cours/ro03-p34-tableau2.webp | Diapo 34 : tableau, itération 2 et optimum
```
