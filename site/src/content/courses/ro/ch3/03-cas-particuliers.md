---
id: ch3-cas-particuliers
title: Lire les cas particuliers dans le tableau
chapter: ch3
order: 3
updated: 2027-01-01
objectives:
  - Diagnostiquer les cinq cas directement dans un tableau du Simplexe
  - Relier chaque diagnostic au cas géométrique correspondant
  - Reconnaître une dégénérescence et savoir qu’elle n’empêche pas de conclure
sources:
  - RO_04.pdf (diapos 53 à 61)
---

:::essentiel
Le Simplexe reconnaît tout seul les situations particulières, **sans dessin**, rien qu’en lisant le tableau :

| Cas | Ce qu’on lit dans le tableau |
|---|---|
| **1. Optimum unique** | Ligne $-Z$ toute $\le 0$, et **toutes** les variables hors base ont un coefficient **strictement négatif**. |
| **2. Infinité d’optimums** | Ligne $-Z$ toute $\le 0$, mais une **variable hors base** a un coefficient **égal à 0**. |
| **3. Non réalisable** | Tableau optimal (Grand $M$), mais une **variable artificielle reste en base avec une valeur $> 0$**. |
| **4. Non borné** | Une variable peut entrer (coefficient $> 0$), mais **tous** les coefficients de sa colonne sont $\le 0$ : aucun rapport à calculer. |
| **5. Dégénéré** | **Égalité** du plus petit rapport entre deux lignes ; au tableau suivant, une variable **de base vaut 0**. |
:::

Les exemples du cours reprennent les problèmes du chapitre 2 : vous pouvez comparer chaque tableau au graphique.

## Cas 2 · Infinité de solutions ($\max Z = 4x_1 + 2x_2$)

:::simplex[Tableau optimal : une variable hors base à coefficient nul]
| Base | $x_1$ | $x_2$ | $e_1$ | $e_2$ | [rhs]$C$ |
|---|---:|---:|---:|---:|---:|
| $x_1$ | $1$ | $1/2$ | $1/2$ | $0$ | [ok]$9/2$ |
| $e_2$ | $0$ | $3/2$ | $-1/2$ | $1$ | $9/2$ |
| [obj]$-Z$ | $0$ | $0$ | $-2$ | $0$ | $-18$ |
:::

Tout est $\le 0$ : c’est optimal, avec $Z^* = 18$ en $(4{,}5;\ 0)$. Mais $x_2$, **hors base**, a un coefficient $0$ : la faire entrer ne change pas $Z$. On obtient alors l’autre sommet optimal $(3, 3)$, et tout le segment entre les deux est optimal.

## Cas 3 · Non réalisable ($2x_1 + x_2 \le 4$, $x_1 + 2x_2 \ge 9$)

:::simplex[Fin du Simplexe : l’artificielle reste en base]
| Base | $x_1$ | $x_2$ | $e_1$ | $e_2$ | $V$ | [rhs]$C$ |
|---|---:|---:|---:|---:|---:|---:|
| $x_2$ | $2$ | $1$ | $1$ | $0$ | $0$ | $4$ |
| $V$ | $-3$ | $0$ | $-2$ | $-1$ | $1$ | $1$ |
| [obj]$-Z$ | $-1 - 3M$ | $0$ | $-2 - 2M$ | $-M$ | $0$ | $M - 8$ |
:::

Tous les coefficients sont négatifs, le Simplexe s’arrête. Mais **$V = 1 > 0$** est en base : il n’existe aucune solution réalisable (la région vide du chapitre 2).

## Cas 4 · Non borné ($2x_1 + x_2 \ge 9$, $x_1 + 2x_2 \ge 9$)

:::simplex[Une colonne entrante sans coefficient positif]
| Base | $x_1$ | $x_2$ | $e_1$ | [enter]$e_2$ | [rhs]$C$ |
|---|---:|---:|---:|---:|---:|
| $x_1$ | $1$ | $2$ | $0$ | $-1$ | $9$ |
| $x_2$ | $0$ | $3$ | $1$ | $-2$ | $9$ |
| [obj]$-Z$ | $0$ | $-6$ | $0$ | $4$ | $-36$ |
:::

$e_2$ devrait entrer (coefficient $4 > 0$), mais sa colonne ne contient que des coefficients négatifs ($-1$ et $-2$) : aucune ligne ne limite sa croissance, $Z$ peut augmenter sans fin. Attention, ce tableau est recopié de la diapositive 58 et n’est pas tout à fait cohérent : $x_2$ y est notée en base alors que sa colonne n’est pas unitaire. Retenez le diagnostic, qui lui est correct : colonne entrante sans coefficient positif, donc non borné.

## Cas 5 · Dégénérescence

Le cours ajoute à l’exemple de l’usine une troisième contrainte, **redondante** : $x_1 \le 4{,}5$.

$$
\begin{aligned}
&\max Z = 3x_1 + 2x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + x_2 \le 9 \\
  & x_1 + 2x_2 \le 9 \\
  & x_1 \le 4{,}5
\end{aligned}\right.
\end{aligned}
$$

Au premier tableau, $x_1$ entre, et les rapports des lignes $e_1$ et $e_3$ sont **égaux** ($9/2$). On choisit arbitrairement $e_3$ : au tableau suivant, $e_1$ reste en base **avec la valeur 0**. À l’itération d’après, le Simplexe change de base **sans changer de point** : il reste en $(4{,}5;\ 0)$ avec $Z = 27/2$, puis atteint l’optimum $(3, 3)$, $Z^* = 15$.

:::definition[PL dégénéré]
Un PL à $n$ variables est **dégénéré** si au moins $n + 1$ contraintes (contraintes de signe comprises) se coupent en un même sommet. Ici, en $(4{,}5;\ 0)$, trois droites se rencontrent : $2x_1 + x_2 = 9$, $x_1 = 4{,}5$ et $x_2 = 0$. Plusieurs bases décrivent alors le **même** sommet.
:::

:::piege
Une égalité des rapports n’est qu’un **signe** possible de dégénérescence ; la confirmation, c’est une variable de base qui vaut $0$ au tableau suivant. Et la dégénérescence n’empêche pas de conclure : le Simplexe finit par trouver l’optimum (ici $Z^* = 15$). La diapositive 60 écrit « $e_1$ et $e_2$ » comme candidates à la sortie : ce sont $e_1$ et $e_3$ qui ont le même rapport.
:::

```diagram
type: flow
dir: TB
title: Lire un tableau du Simplexe
node check "Ligne −Z toute ≤ 0 ?" [accent]
  shape: diamond
node col "Un coefficient > 0 dans la colonne entrante ?" [amber]
  shape: diamond
node unb "Non borné" [red]
  sub: Z → +∞
node ratio "Pivoter" [muted]
  sub: rapport minimal
node art "Une artificielle > 0 en base ?" [amber]
  shape: diamond
node inf "Non réalisable" [red]
  sub: aucune solution
node zero "Une hors base à coefficient 0 ?" [amber]
  shape: diamond
node mult "Infinité d’optimums" [green]
  sub: segment optimal
node uniq "Optimum unique" [green]
  sub: lire la colonne C
check -> col : non
col -> unb : non
col -> ratio : oui
check -> art : oui
art -> inf : oui
art -> zero : non
zero -> mult : oui
zero -> uniq : non
```

:::autoeval
1. Tableau optimal : la variable hors base $e_1$ a un coefficient $0$ dans la ligne $-Z$. Que conclure ?
   - [ ] L’optimum est unique
   - [x] Il y a une infinité de solutions optimales
   - [ ] Le problème est dégénéré

   > Faire entrer $e_1$ ne change pas $Z$ : on obtient un autre sommet optimal, et le segment entre les deux est optimal.
2. $x_3$ doit entrer, mais sa colonne vaut $(-2,\ 0,\ -1)$. Que conclure ?
   - [x] Solution non bornée
   - [ ] Problème non réalisable
   - [ ] Il faut choisir une autre variable entrante

   > Aucun coefficient positif dans la colonne : aucun rapport ne limite $x_3$, et $Z$ croît sans fin.
3. Deux lignes ont le même plus petit rapport. Que se passe-t-il au tableau suivant ?
   - [ ] Le problème devient non borné
   - [x] Une variable de base prend la valeur 0 (dégénérescence)
   - [ ] Le Simplexe s’arrête

   > La ligne qui ne sort pas voit son second membre tomber à 0 : c’est le signe d’un sommet où se coupent plus de contraintes que nécessaire.
:::

```source title="Cours RO_04 · les cas particuliers"
assets/ro/cours/ro04-p56-cas-infini.webp | Diapo 56 : une variable hors base à coefficient 0 (infinité de solutions)
assets/ro/cours/ro04-p58-cas-nonborne.webp | Diapo 58 : colonne entrante toute ≤ 0 (non borné)
assets/ro/cours/ro04-p60-degenere.webp | Diapo 60 : égalité des rapports et dégénérescence
```
