---
id: ch5-branch-and-bound
title: L’algorithme Branch & Bound
chapter: ch5
order: 2
updated: 2027-01-01
objectives:
  - Séparer un problème en deux sous-problèmes sur une variable fractionnaire
  - Savoir quand arrêter une branche (non réalisable, solution entière, borne)
  - Construire l’arbre complet et justifier l’optimum
sources:
  - RO_06_IP.pdf (diapos 13 à 29)
---

:::essentiel
**Branch & Bound** (séparation et évaluation) trouve la solution entière **optimale** sans énumérer toutes les solutions. Chaque nœud de l’arbre est un PL :

1. **Évaluer** : résoudre la relaxation linéaire du nœud.
2. **Séparer** : si une variable qui doit être entière vaut une fraction $v$ (par exemple $x_1 = 2{,}75$), aucune solution entière n’a $2 < x_1 < 3$. On crée deux sous-problèmes, l’un avec $x_1 \le \lfloor v \rfloor$, l’autre avec $x_1 \ge \lceil v \rceil$. Chacun **hérite** de toutes les contraintes de ses ancêtres.
3. **Arrêter une branche** dans l’un de ces trois cas :
   - le nœud est **non réalisable** ;
   - sa solution est **entière** : c’est une solution candidate, on garde la meilleure trouvée ;
   - **borne** : en maximisation, sa valeur relaxée est inférieure ou égale à la meilleure solution entière déjà connue. Ses descendants ne pourront pas faire mieux, on coupe la branche.
:::

:::intuition
Séparer ne fait que **retirer** de la région une bande qui ne contient aucun point entier : la solution entière optimale est forcément dans l’un des deux morceaux. Et en maximisation, la valeur d’un nœud fils est toujours inférieure ou égale à celle de son père, puisqu’on a ajouté une contrainte. C’est ce qui rend l’élagage par borne sûr.
:::

## L’exemple complet du cours

$$
\begin{aligned}
&\max Z = 3x_1 + x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 4x_1 + 2x_2 \le 11 \\
  & x_1, x_2 \in \mathbb{Z}_+
\end{aligned}\right.
\end{aligned}
$$

```bnb title="Arbre de Branch & Bound : max 3x₁ + x₂ sous 4x₁ + 2x₂ ≤ 11"
{
  "width": 660, "height": 420, "boxW": 156, "boxH": 64,
  "nodes": [
    { "id": "P1", "x": 330, "y": 46, "title": "P1 · relaxation", "sol": "x′ = (2,75 ; 0)", "z": "z₁ = 33/4 = 8,25", "status": "branch" },
    { "id": "P2", "x": 195, "y": 152, "title": "P2 · séparer sur x₂", "sol": "x′ = (2 ; 1,5)", "z": "z₂ = 15/2 = 7,5", "status": "branch" },
    { "id": "P3", "x": 495, "y": 152, "title": "P3 · non réalisable", "sol": "x₁ ≥ 3 : 4x₁ ≥ 12 > 11", "z": "région vide", "status": "infeasible" },
    { "id": "P4", "x": 100, "y": 262, "title": "P4 · solution entière", "sol": "x = (2, 1)", "z": "z₄ = 7", "status": "optimal" },
    { "id": "P5", "x": 325, "y": 262, "title": "P5 · séparer sur x₁", "sol": "x′ = (1,75 ; 2)", "z": "z₅ = 29/4 = 7,25", "status": "branch" },
    { "id": "P6", "x": 225, "y": 374, "title": "P6 · coupé par la borne", "sol": "x′ = (1 ; 3,5)", "z": "z₆ = 6,5 ≤ 7", "status": "pruned" },
    { "id": "P7", "x": 445, "y": 374, "title": "P7 · non réalisable", "sol": "x₁ = 2, x₂ ≥ 2 : 12 > 11", "z": "région vide", "status": "infeasible" }
  ],
  "edges": [
    { "from": "P1", "to": "P2", "label": "x₁ ≤ 2" },
    { "from": "P1", "to": "P3", "label": "x₁ ≥ 3" },
    { "from": "P2", "to": "P4", "label": "x₂ ≤ 1" },
    { "from": "P2", "to": "P5", "label": "x₂ ≥ 2" },
    { "from": "P5", "to": "P6", "label": "x₁ ≤ 1" },
    { "from": "P5", "to": "P7", "label": "x₁ ≥ 2" }
  ],
  "note": "En P6, x₂ = 3,5 n’est pas entier, mais on ne sépare pas : 6,5 ≤ 7, la solution entière de P4 ne peut plus être battue."
}
```

| Nœud | Contraintes ajoutées (cumulées) | Solution relaxée | $z$ | Décision |
|---|---|---|---:|---|
| $P_1$ | aucune | $(2{,}75;\ 0)$ | $8{,}25$ | $x_1$ fractionnaire : séparer |
| $P_2$ | $x_1 \le 2$ | $(2;\ 1{,}5)$ | $7{,}5$ | $x_2$ fractionnaire : séparer |
| $P_3$ | $x_1 \ge 3$ | | | non réalisable : $4 \cdot 3 = 12 > 11$ |
| $P_4$ | $x_1 \le 2,\ x_2 \le 1$ | $(2, 1)$ | $7$ | **entière** : meilleure solution connue |
| $P_5$ | $x_1 \le 2,\ x_2 \ge 2$ | $(1{,}75;\ 2)$ | $7{,}25$ | $7{,}25 > 7$ : peut encore battre $P_4$, séparer |
| $P_6$ | $x_1 \le 1,\ x_2 \ge 2$ | $(1;\ 3{,}5)$ | $6{,}5$ | **coupé** : $6{,}5 \le 7$ |
| $P_7$ | $x_1 \le 2,\ x_1 \ge 2,\ x_2 \ge 2$ | | | non réalisable : $4 \cdot 2 + 2 \cdot 2 = 12 > 11$ |

: Sous-problèmes de l’arbre, dans l’ordre du cours

Tous les nœuds sont fermés : la solution optimale est $x^* = (2, 1)$, avec $Z^* = 7$.

Calcul de $P_5$ : avec $x_2 \ge 2$, la contrainte donne $4x_1 \le 11 - 2x_2$, donc $Z = 3x_1 + x_2 \le 8{,}25 - 0{,}5\,x_2$. Le maximum est en $x_2 = 2$, d’où $x_1 = 1{,}75$ et $z_5 = 7{,}25$.

:::exam[À retenir]
- **Héritage des contraintes.** $P_7$ contient $x_1 \le 2$ (hérité de $P_2$), $x_2 \ge 2$ (hérité de $P_5$) et $x_1 \ge 2$ (nouveau), donc $x_1 = 2$.
- **Justifier une coupe.** Écrivez toujours la comparaison : en maximisation, $z_{\text{nœud}} \le$ meilleure solution entière connue. Ajouter des contraintes ne peut qu’abaisser $z$.
:::

:::piege
Une variable fractionnaire ne suffit pas pour séparer. En $P_6$, $x_2 = 3{,}5$ mais la borne ($6{,}5 \le 7$) ferme déjà le nœud : séparer serait du travail inutile.
:::

::::exercice[Premier branchement]
Pour le PNE $\max Z = 8x_1 + 5x_2$ sous $x_1 + x_2 \le 6$ et $9x_1 + 5x_2 \le 45$ (leçon précédente), la relaxation donne $x' = (3{,}75;\ 2{,}25)$. Écrivez les deux sous-problèmes du premier branchement sur $x_1$.

:::solution
On exclut la bande $3 < x_1 < 4$, qui ne contient aucun entier :

- sous-problème gauche : les contraintes de départ, plus $x_1 \le 3$ ;
- sous-problème droit : les contraintes de départ, plus $x_1 \ge 4$.

La solution entière optimale, $(5, 0)$ avec $Z^* = 40$, se trouve dans le sous-problème droit. C’est le découpage que montre la diapositive 13 du cours.
:::
::::

:::autoeval
1. Le nœud courant a pour solution relaxée $x_1 = 4{,}3$. Quels sous-problèmes crée-t-on ?
   - [ ] $x_1 \le 4{,}3$ et $x_1 \ge 4{,}3$
   - [x] $x_1 \le 4$ et $x_1 \ge 5$
   - [ ] $x_1 = 4$ et $x_1 = 5$

   > On exclut la bande $4 < x_1 < 5$ qui ne contient aucun entier.
2. En maximisation, la meilleure solution entière connue vaut $30$. Un nœud a une valeur relaxée de $28{,}5$. Que fait-on ?
   - [ ] On le sépare
   - [x] On le coupe : aucun de ses descendants ne dépassera $28{,}5$
   - [ ] On l’arrondit

   > La valeur d’un descendant est au plus $28{,}5 < 30$ : la branche ne peut pas améliorer la solution connue.
3. Dans l’exemple du cours, pourquoi $P_7$ est-il non réalisable ?
   - [x] Il impose $x_1 = 2$ et $x_2 \ge 2$, donc $4x_1 + 2x_2 \ge 12 > 11$
   - [ ] Sa valeur est inférieure à $7$
   - [ ] $x_1$ n’y est pas entier

   > Les contraintes héritées $x_1 \le 2$ et $x_2 \ge 2$, avec la nouvelle $x_1 \ge 2$, vident la région.
:::

```source title="Cours RO_06 · Branch & Bound"
assets/ro/cours/ro06-p13-bnb-principe.webp | Diapo 13 : la séparation x₁ ≤ 3 ou x₁ ≥ 4
assets/ro/cours/ro06-p28-bnb-arbre.webp | Diapo 28 : l’arbre complet, de P1 à P7
assets/ro/cours/ro06-p29-bounding.webp | Diapo 29 : l’élagage de P6 grâce à P4
```
