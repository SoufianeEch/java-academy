---
id: ch3-grand-m
title: Démarrer le Simplexe avec le Grand M
chapter: ch3
order: 2
updated: 2027-01-01
objectives:
  - Expliquer pourquoi l’origine n’est pas une base de départ avec des contraintes ≥ ou =
  - Ajouter des variables artificielles pénalisées par −M et mettre le tableau sous forme canonique
  - Conclure correctement à la fin (optimum ou problème non réalisable)
sources:
  - RO_04.pdf (diapos 36 à 52)
---

:::essentiel
Le Simplexe a besoin d’une **base de départ réalisable**. Avec des contraintes $\le$, les variables d’écart la donnent : à l’origine, $e_i = b_i \ge 0$. Avec une contrainte $\ge$ ou $=$, ça ne marche plus :

- $x_1 + 2x_2 \ge 9$ devient $x_1 + 2x_2 - e_2 = 9$ ; à l’origine, $e_2 = -9 < 0$ : pas réalisable ;
- une égalité n’a **aucune** variable d’écart pour entrer dans la base.

La **méthode du Grand $M$** contourne le problème :

1. on ajoute une **variable artificielle** $V_i \ge 0$ à chaque contrainte $\ge$ ou $=$ ; elles forment la base de départ ;
2. on la **pénalise** dans l’objectif par $-M V_i$, avec $M$ un nombre très grand : $\max Z = c^Tx - M\sum V_i$ ;
3. **avant la première itération**, on annule les $-M$ des colonnes artificielles dans la ligne $-Z$ : $L_{-Z} \leftarrow L_{-Z} + M\, L_{V_i}$ pour chaque ligne artificielle ;
4. on applique le Simplexe normalement. À la fin : si toutes les $V_i = 0$, la solution est optimale ; si une $V_i > 0$ reste en base, le problème **n’a pas de solution réalisable**.
:::

:::intuition
La pénalité $-MV$ rend toute solution avec $V > 0$ catastrophique pour l’objectif. Le Simplexe, qui cherche à améliorer $Z$, va donc **chasser** les variables artificielles de la base dès qu’il le peut. Une fois qu’elles sont sorties, on est sur un vrai sommet du problème de départ.
:::

## Exemple du cours, pas à pas

$$
\begin{aligned}
&\max Z = 3x_1 + 2x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + x_2 \le 9 \\
  & x_1 + 2x_2 \ge 9 \\
  & x_1, x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$

Forme standard avec variable artificielle :

$$
\begin{aligned}
&\max Z = 3x_1 + 2x_2 - MV \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + x_2 + e_1 = 9 \\
  & x_1 + 2x_2 - e_2 + V = 9
\end{aligned}\right.
\end{aligned}
$$

:::simplex[Forme canonique : L₋Z ← L₋Z + M·L_V]
| Base | $x_1$ | [enter]$x_2$ | $e_1$ | $e_2$ | $V$ | [rhs]$C$ | [ratio]$\theta_i$ |
|---|---:|---:|---:|---:|---:|---:|---:|
| $e_1$ | $2$ | $1$ | $1$ | $0$ | $0$ | $9$ | $9$ |
| [leave]$V$ | $1$ | [pivot]$2$ | $0$ | $-1$ | $1$ | $9$ | [min]$9/2$ |
| [obj]$-Z$ | $3 + M$ | $2 + 2M$ | $0$ | $-M$ | $0$ | $9M$ | |

Avant l’opération, la ligne $-Z$ valait $(3,\ 2,\ 0,\ 0,\ -M \mid 0)$ : le $-M$ sous $V$ empêchait $V$ d’être une variable de base. Comme $M$ est très grand, $2 + 2M > 3 + M$ : $x_2$ entre, $V$ sort.
:::

:::simplex[Itération 1 · V est sortie]
| Base | [enter]$x_1$ | $x_2$ | $e_1$ | $e_2$ | $V$ | [rhs]$C$ | [ratio]$\theta_i$ |
|---|---:|---:|---:|---:|---:|---:|---:|
| [leave]$e_1$ | [pivot]$3/2$ | $0$ | $1$ | $1/2$ | $-1/2$ | $9/2$ | [min]$3$ |
| $x_2$ | $1/2$ | $1$ | $0$ | $-1/2$ | $1/2$ | $9/2$ | $9$ |
| [obj]$-Z$ | $2$ | $0$ | $0$ | $1$ | $-1 - M$ | $-9$ | |

On est maintenant sur un vrai sommet du problème, $(0;\ 4{,}5)$ avec $Z = 9$. $x_1$ entre (coefficient $2$), $e_1$ sort.
:::

:::simplex[Itération 2]
| Base | $x_1$ | $x_2$ | $e_1$ | [enter]$e_2$ | $V$ | [rhs]$C$ | [ratio]$\theta_i$ |
|---|---:|---:|---:|---:|---:|---:|---:|
| [leave]$x_1$ | $1$ | $0$ | $2/3$ | [pivot]$1/3$ | $-1/3$ | $3$ | [min]$9$ |
| $x_2$ | $0$ | $1$ | $-1/3$ | $-2/3$ | $2/3$ | $3$ | |
| [obj]$-Z$ | $0$ | $0$ | $-4/3$ | $1/3$ | $-M - 1/3$ | $-15$ | |

Sommet $(3, 3)$ avec $Z = 15$. Mais $e_2$ a encore un coefficient positif : ce n’est pas fini. Seule la ligne $x_1$ a un coefficient positif dans la colonne $e_2$ : $x_1$ sort.
:::

:::simplex[Itération 3 · tableau optimal]
| Base | $x_1$ | $x_2$ | $e_1$ | $e_2$ | $V$ | [rhs]$C$ |
|---|---:|---:|---:|---:|---:|---:|
| $e_2$ | $3$ | $0$ | $2$ | $1$ | $-1$ | [ok]$9$ |
| $x_2$ | $2$ | $1$ | $1$ | $0$ | $0$ | [ok]$9$ |
| [obj]$-Z$ | $-1$ | $0$ | $-2$ | $0$ | $-M$ | $-18$ |
:::

Solution optimale : $x_2^* = 9$, $e_2 = 9$, et $x_1 = e_1 = V = 0$, avec $Z^* = 18$. Comme **$V = 0$**, la solution est bien réalisable. On retrouve le sommet $(0, 9)$ obtenu graphiquement pour ce même problème au chapitre 2.

:::piege
L’étape qui fait perdre le plus de points : **oublier la mise sous forme canonique**. Si la ligne $-Z$ garde un $-M$ sous une variable artificielle de base, toutes les itérations suivantes sont fausses. Faites $L_{-Z} \leftarrow L_{-Z} + M\, L_{V_i}$ pour **chaque** ligne artificielle, avant tout.
:::

:::exam[Minimisation et Grand M]
Pour un $\min Z$, transformez d’abord en $\max Z' = -Z$, puis ajoutez $-MV_i$ à $Z'$ :
$$
\min Z = 2x_1 + 3x_2 \;\Longrightarrow\; \max Z' = -2x_1 - 3x_2 - MV_1 - MV_2
$$
Les règles du tableau restent exactement les mêmes. À la fin, $Z^* = -Z'^*$.
:::

## Variables sans restriction de signe

Une variable libre $x_k$ se remplace par $x_k = x_k^+ - x_k^-$ avec $x_k^+, x_k^- \ge 0$. Dans une solution de base, **l’une des deux au moins vaut 0** : leurs colonnes sont opposées, elles ne peuvent pas être en base ensemble.

::::exercice[Préparer un tableau au Grand M]
Écrivez la forme standard pénalisée et la ligne $-Z$ canonique de
$$
\begin{aligned}
&\max Z = x_1 + x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & x_1 + x_2 \ge 2 \\
  & x_1 \le 4 \\
  & x_1, x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$

:::solution
Forme standard : $x_1 + x_2 - e_1 + V = 2$ et $x_1 + e_2 = 4$, avec $\max Z = x_1 + x_2 - MV$.

Ligne $-Z$ initiale (colonnes $x_1, x_2, e_1, e_2, V \mid C$) : $(1,\ 1,\ 0,\ 0,\ -M \mid 0)$.

On ajoute $M \times$ (ligne de $V$) $= M \times (1,\ 1,\ -1,\ 0,\ 1 \mid 2)$ :
$$(1 + M,\ \ 1 + M,\ \ -M,\ \ 0,\ \ 0 \mid 2M).$$
Le $-M$ sous $V$ a disparu : $e_2$ et $V$ forment une base canonique, on peut commencer.
:::
::::

:::autoeval
1. Pourquoi ajoute-t-on une variable artificielle à une contrainte $\ge$ ?
   - [x] Parce que sa variable d’excédent vaudrait une valeur négative à l’origine
   - [ ] Pour changer le sens de l’inégalité
   - [ ] Pour rendre le problème non borné

   > $x_1 + 2x_2 - e_2 = 9$ donne $e_2 = -9$ en $x_1 = x_2 = 0$ : l’excédent ne peut pas servir de variable de base.
2. À la fin du Simplexe, une variable artificielle vaut $V_1 = 2$ en base. Que conclure ?
   - [ ] La solution est optimale
   - [ ] Il faut augmenter $M$
   - [x] Le problème n’a pas de solution réalisable

   > Une artificielle strictement positive à l’optimum signifie qu’aucun point ne satisfait toutes les contraintes d’origine.
3. Quelle opération fait-on juste après avoir écrit le tableau initial au Grand $M$ ?
   - [x] $L_{-Z} \leftarrow L_{-Z} + M\, L_{V_i}$ pour chaque ligne artificielle
   - [ ] Diviser la ligne $-Z$ par $M$
   - [ ] Faire entrer la variable artificielle

   > Il faut annuler le $-M$ sous chaque variable artificielle pour qu’elles forment une base canonique.
:::

```source title="Cours RO_04 · variables non signées et Grand M"
assets/ro/cours/ro04-p36-nonsigne.webp | Diapo 36 : décomposer une variable non signée en x⁺ − x⁻
assets/ro/cours/ro04-p43-grandm.webp | Diapo 43 : le principe de la pénalité −MV
assets/ro/cours/ro04-p45-grandm-ex.webp | Diapo 45 : l’opération initiale qui annule −M dans la ligne −Z
```
