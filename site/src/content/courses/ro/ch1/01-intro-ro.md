---
id: ch1-intro-ro
title: Qu’est-ce que la Recherche Opérationnelle ?
chapter: ch1
order: 1
updated: 2027-01-01
objectives:
  - Définir la Recherche Opérationnelle et dire d’où elle vient
  - Nommer les trois composantes de tout modèle d’optimisation
  - Reconnaître si un problème est un Programme Linéaire (PL)
sources:
  - RO_01.pdf (diapos 2 à 10)
---

:::essentiel
La **Recherche Opérationnelle** (RO), aussi appelée *science de la décision* ou *science de la gestion*, est une approche scientifique pour **prendre la meilleure décision possible** quand les **ressources sont limitées**.

Elle procède toujours de la même façon :

1. on **décrit** le système réel par un **modèle mathématique** simplifié ;
2. on **cherche la solution optimale** de ce modèle ;
3. on s’en sert pour **décider**.

Le nom vient de la Seconde Guerre mondiale : des scientifiques anglais ont étudié l’allocation optimale des ressources pour les opérations militaires (déploiement des radars, gestion des convois, missions de bombardement). *Military Operations Research* est devenu *Operations Research*, la Recherche Opérationnelle.
:::

## Les trois composantes d’un modèle d’optimisation

Un modèle d’optimisation cherche les valeurs des **variables de décision** qui **respectent les contraintes** et **optimisent** (maximisent ou minimisent) une **fonction objectif**.

| Composante | Ce que c’est | Exemple |
|---|---|---|
| **Variables de décision** $x_1, \dots, x_n$ | Les quantités que l’on contrôle et qui influencent la performance | Nombre d’unités de chaque produit à fabriquer |
| **Fonction objectif** $Z$ (ou *fonction économique*) | La grandeur à maximiser ou à minimiser | Profit total, coût total, temps |
| **Contraintes** | Les restrictions imposées aux variables | Heures machine disponibles, demande, $x_j \ge 0$ |

:::intuition
Modéliser, c’est **simplifier** : on garde seulement ce qui compte pour la décision et on ignore le reste. Le schéma ci-dessous résume le chemin complet, du problème posé en mots jusqu’à la décision.

```diagram
type: flow
dir: LR
title: Du problème réel à la décision
node p "Problème réel" [muted]
  sub: Ressources limitées
node m "Modèle" [accent]
  sub: Variables, objectif, contraintes
node r "Résolution" [green]
  sub: Graphique, Simplexe, B&B
node d "Décision" [amber]
  sub: Plan optimal
p -> m : Abstraction
m -> r : Algorithme
r -> d : Interprétation
```
:::

## Quand un modèle est-il un Programme Linéaire ?

:::definition[Fonction et inégalité linéaires]
Une fonction $f(x_1, \dots, x_n)$ est **linéaire** si et seulement si elle s’écrit
$$
f(x_1, \dots, x_n) = c_1 x_1 + c_2 x_2 + \dots + c_n x_n \quad\text{avec } c_1, \dots, c_n \text{ des constantes.}
$$
Pour toute fonction linéaire $f$ et toute constante $b$, les inégalités $f(x_1, \dots, x_n) \le b$ et $f(x_1, \dots, x_n) \ge b$ sont des **inégalités linéaires**.
:::

Un problème d’optimisation est un **Programme Linéaire** quand :

- la fonction objectif est **linéaire** ;
- chaque contrainte est une **équation ou une inégalité linéaire** ;
- une **contrainte de signe** peut être associée à chaque variable (le plus souvent $x_j \ge 0$).

:::piege
Une expression reste linéaire même si ses **coefficients** ont l’air compliqués. Dans $e^a x_1 + \ln(b)\, x_2$, les nombres $e^a$ et $\ln(b)$ sont des **constantes** quand $a$ et $b$ sont connus. Ce qui casse la linéarité, ce sont les **variables** : un produit $x_i x_j$, un carré $x_j^2$, une racine $\sqrt{x_j}$ ou un inverse $1/x_j$.
:::

:::exercice[Linéaire ou non ?]
Pour chaque inégalité du cours, dites si elle est linéaire ($a$, $b$, $c$ sont des constantes).

1. $-2x_1 + 5x_2 - x_3 \le 4$
2. $2x_1 x_2 + 2x_3 + 3x_4 \le 2$
3. $2x_1 + 3x_1 \le 3 - x_2$
4. $e^a x_1 + \ln(b)\, x_2 \le x_3 + c$
5. $(x_1 + 2x_2)(x_2 + x_3) \le 4$
6. $(x_1 + 2x_2) + (x_2 + x_3) \le 4$

::::solution
| | Linéaire ? | Pourquoi |
|---|---|---|
| 1 | **Oui** | Combinaison de $x_1, x_2, x_3$ à coefficients constants. |
| 2 | **Non** | Le terme $x_1 x_2$ est un produit de deux variables. |
| 3 | **Oui** | Se réécrit $5x_1 + x_2 \le 3$. |
| 4 | **Oui** | $e^a$ et $\ln(b)$ sont des constantes ; se réécrit $e^a x_1 + \ln(b)\,x_2 - x_3 \le c$. |
| 5 | **Non** | En développant on obtient $x_1x_2$, $x_2^2$, $x_2x_3$ : termes de degré 2. |
| 6 | **Oui** | Se simplifie en $x_1 + 3x_2 + x_3 \le 4$. |
::::
:::

:::autoeval
1. Laquelle de ces notions **n’est pas** une composante d’un modèle d’optimisation ?
   - [ ] Les variables de décision
   - [ ] La fonction objectif
   - [x] L’algorithme du Simplexe
   - [ ] Les contraintes

   > Le Simplexe est une **méthode de résolution** du modèle, pas une partie du modèle. Le modèle, lui, se compose des variables, de l’objectif et des contraintes.
2. L’inégalité $3x_1 - x_2^2 \le 7$ est-elle linéaire ?
   - [ ] Oui, car les coefficients $3$ et $-1$ sont constants
   - [x] Non, à cause du terme $x_2^2$

   > Un coefficient constant ne suffit pas : chaque variable doit apparaître au **degré 1**. Le carré $x_2^2$ rend l’inégalité non linéaire.
3. D’où vient le nom « Recherche Opérationnelle » ?
   - [x] Des opérations militaires de la Seconde Guerre mondiale
   - [ ] De la recherche en informatique des années 1980
   - [ ] Des opérations bancaires

   > *Military Operations Research* désignait l’étude scientifique de l’allocation des ressources militaires (radars, convois) ; le terme est devenu *Operations Research*.
:::

```source title="Cours RO_01 · définition, modèle d’optimisation, linéarité"
assets/ro/cours/ro01-p02-def.webp | Diapo 2 : définition de la Recherche Opérationnelle
assets/ro/cours/ro01-p06-modele.webp | Diapo 6 : les trois composantes d’un modèle d’optimisation
assets/ro/cours/ro01-p09-lineaire.webp | Diapo 9 : fonction et inégalité linéaires
```
