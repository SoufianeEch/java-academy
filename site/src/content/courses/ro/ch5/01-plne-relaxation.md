---
id: ch5-plne-relaxation
title: Variables entières et relaxation linéaire
chapter: ch5
order: 1
updated: 2027-01-01
objectives:
  - Reconnaître un programme linéaire en nombres entiers (pur, mixte, binaire)
  - Écrire la relaxation linéaire d’un PNE et utiliser ses bornes
  - Expliquer pourquoi arrondir la solution relaxée ne donne pas l’optimum
sources:
  - RO_06_IP.pdf (diapos 2 à 13)
---

:::essentiel
Dans beaucoup de problèmes, une décision ne peut pas être fractionnaire : on prend un objet ou pas, on construit un entrepôt ou pas. On impose alors $x_j$ **entier** ($x_j \in \mathbb{Z}_+$) ou **binaire** ($x_j \in \{0, 1\}$).

- **Programmation (pure) en nombres entiers** : toutes les variables sont entières.
- **Programmation mixte entière** : certaines variables sont entières, les autres continues.
- **Programmation 0–1 (binaire)** : toutes les variables valent $0$ ou $1$.

Le Simplexe ne s’applique pas directement : la région réalisable n’est plus un polyèdre mais un ensemble de **points isolés**, sans sommets. On résout ces problèmes par **Branch & Bound** (leçon suivante), qui s’appuie sur la **relaxation linéaire**.
:::

::::exemple[Le problème du sac à dos]
Votre sac supporte au plus **11 kg**. Vous avez cinq objets (17 kg au total, impossible de tout prendre) :

| Objet | Guitare | PC | Téléphone | Livre | Tablette |
|---|---:|---:|---:|---:|---:|
| Valeur | 2 | 3 | 4 | 1 | 3 |
| Poids (kg) | 4 | 5 | 3 | 1 | 4 |

Avec $x_j = 1$ si on prend l’objet $j$ :

$$
\begin{aligned}
&\max Z = 2x_1 + 3x_2 + 4x_3 + x_4 + 3x_5 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 4x_1 + 5x_2 + 3x_3 + x_4 + 4x_5 \le 11 \\
  & x_j \in \{0, 1\}
\end{aligned}\right.
\end{aligned}
$$

**Si l’on autorise les fractions** ($0 \le x_j \le 1$), le Simplexe donne $x = (0, \frac{3}{5}, 1, 1, 1)$ : la tablette, le livre, le téléphone et 60 % du PC, pour une valeur de $9{,}8$. Prendre 60 % d’un PC n’a pas de sens. Arrondir ne marche pas non plus : avec le PC entier, le sac pèse 13 kg ; sans le PC, il reste 3 kg inutilisés, sans garantie d’optimum.

**La vraie solution 0–1** est la guitare, le téléphone et la tablette (exactement 11 kg), pour une valeur de $9$. On peut la trouver en listant les $2^5 = 32$ combinaisons, mais avec 50 objets il y en aurait plus de $10^{15}$ : il faut une autre méthode.

:::piege[Une coquille dans les diapositives]
La diapositive du sac à dos écrit « $z^* = 11$ » pour la relaxation. Or $3 \cdot \frac{3}{5} + 4 + 1 + 3 = 9{,}8$ : le nombre $11$ est le **poids** du sac plein ($5 \cdot \frac{3}{5} + 3 + 1 + 4 = 11$), pas sa valeur.
:::
::::

## La relaxation linéaire

:::definition[Relaxation linéaire]
La **relaxation linéaire** d’un PNE est le PL obtenu en **supprimant les contraintes d’intégralité** : $x_j \in \mathbb{Z}_+$ devient $x_j \ge 0$, et $x_j \in \{0, 1\}$ devient $0 \le x_j \le 1$.
:::

:::theoreme[Bornes données par la relaxation]
Soit $z^*$ l’optimum du PNE et $z'$ celui de sa relaxation.

1. En **maximisation**, $z^* \le z'$ : la relaxation donne une **borne supérieure**.
2. En **minimisation**, $z^* \ge z'$ : elle donne une **borne inférieure**.
3. Si la solution optimale de la relaxation est **entière**, elle est aussi optimale pour le PNE.
4. Si la relaxation est non réalisable ou non bornée, le PNE l’est aussi.
:::

Dans le sac à dos : $z^* = 9 \le z' = 9{,}8$. Relâcher une contrainte ne peut qu’agrandir la région réalisable, donc améliorer (ou laisser égal) l’optimum.

## Pourquoi il ne faut pas arrondir

$$
\begin{aligned}
&\max Z = 8x_1 + 5x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & x_1 + x_2 \le 6 \\
  & 9x_1 + 5x_2 \le 45 \\
  & x_1, x_2 \in \mathbb{Z}_+
\end{aligned}\right.
\end{aligned}
$$

:::intuition
La relaxation atteint son optimum en $x' = (3{,}75;\ 2{,}25)$, avec $z' = 41{,}25$. Les points bleus sont les solutions **entières** réalisables.

```lp2d title="Arrondir la relaxation ne donne pas l’optimum entier"
{
  "xMax": 7, "yMax": 7, "showLattice": true,
  "constraints": [
    { "a": 1, "b": 1, "rhs": 6, "op": "<=", "label": "x₁ + x₂ = 6", "labelT": 0.25, "labelDx": 32 },
    { "a": 9, "b": 5, "rhs": 45, "op": "<=", "label": "9x₁ + 5x₂ = 45", "labelT": 0.62, "labelDx": 44 }
  ],
  "objective": { "c1": 8, "c2": 5, "sense": "max", "zOpt": 40, "zMin": 15, "zMax": 45, "label": "8x₁ + 5x₂" },
  "vertices": [
    { "x": 3.75, "y": 2.25, "label": "Relaxation (3,75 ; 2,25) z′ = 41,25", "dx": 10, "dy": -8 },
    { "x": 4, "y": 2, "label": "(4, 2) non réalisable", "infeasible": true, "dx": 8, "dy": 12 },
    { "x": 3, "y": 3, "label": "(3, 3) Z = 39", "dx": -10, "dy": -8 },
    { "x": 5, "y": 0, "label": "Optimum entier (5, 0) Z* = 40", "optimal": true, "dx": -8, "dy": -14 }
  ],
  "note": "L’optimum entier (5, 0) est loin de la solution relaxée : aucun arrondi de (3,75 ; 2,25) ne l’atteint."
}
```
:::

Les quatre arrondis possibles de $(3{,}75;\ 2{,}25)$ :

| Arrondi | Réalisable ? | $Z = 8x_1 + 5x_2$ |
|---|---|---:|
| $(4, 2)$ | non : $9 \cdot 4 + 5 \cdot 2 = 46 > 45$ | |
| $(4, 3)$ | non : $4 + 3 = 7 > 6$ | |
| $(3, 3)$ | oui | $39$ |
| $(3, 2)$ | oui | $34$ |

Aucun n’est optimal : la solution entière optimale est $x^* = (5, 0)$, avec $Z^* = 40$.

:::piege
Arrondir la solution relaxée peut donner un point **non réalisable**, ou un point réalisable mais **sous-optimal**. La seule garantie que donne la relaxation est une **borne** ($z^* \le 41{,}25$ ici), jamais la solution entière.
:::

::::exercice[Lire les bornes]
Un PNE en **minimisation** a une relaxation d’optimum $z' = 12{,}4$. On connaît une solution entière réalisable de valeur $14$. Que peut-on dire de $z^*$ ?

:::solution
En minimisation, la relaxation donne une borne inférieure : $z^* \ge 12{,}4$. La solution entière connue donne une borne supérieure : $z^* \le 14$. Donc $12{,}4 \le z^* \le 14$. Comme $z^*$ est ici la valeur d’une solution entière, on ne peut pas conclure davantage sans résoudre.
:::
::::

:::autoeval
1. On relâche un PNE en maximisation et on obtient $z' = 20$. Que sait-on ?
   - [x] $z^* \le 20$
   - [ ] $z^* = 20$
   - [ ] $z^* \ge 20$

   > En maximisation, la relaxation donne une borne supérieure de l’optimum entier.
2. La relaxation a pour solution $x' = (4, 7)$. Que conclure pour le PNE ?
   - [x] $(4, 7)$ est aussi optimale pour le PNE
   - [ ] Il faut quand même lancer Branch & Bound
   - [ ] Le PNE est non réalisable

   > Une solution relaxée entière est optimale pour le PNE (propriété 3).
3. Pourquoi ne peut-on pas arrondir la solution relaxée ?
   - [ ] Parce que le Simplexe donne des solutions fausses
   - [x] Parce que l’arrondi peut être non réalisable, ou réalisable mais non optimal
   - [ ] Parce qu’il faut toujours arrondir vers le bas

   > Dans l’exemple du cours, $(4, 2)$ viole une contrainte et $(3, 3)$ vaut $39 < 40$.
:::

```source title="Cours RO_06 · sac à dos, relaxation, arrondi"
assets/ro/cours/ro06-p03-sacados.webp | Diapo 3 : le problème du sac à dos
assets/ro/cours/ro06-p09-relaxation.webp | Diapo 9 : relaxation linéaire d’un PNE
assets/ro/cours/ro06-p12-arrondi.webp | Diapo 12 : l’échec de l’arrondi
```
