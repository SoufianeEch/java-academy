---
id: ch7-arbres-kruskal
title: Arbres couvrants minimum et algorithme de Kruskal
chapter: ch7
order: 1
updated: 2027-01-01
objectives:
  - Reconnaître un arbre grâce à ses propriétés équivalentes
  - Justifier le choix glouton par la propriété de la coupe
  - Dérouler Kruskal et vérifier le résultat
sources:
  - Cours2_Arbres_Flots_Couplages_complet.pdf (diapos 2 à 11)
---

:::essentiel
On veut relier $n$ sites (fibre, électricité, routes) au **coût total minimal**. La meilleure structure est un **arbre** : aucun lien n’y est superflu. On cherche donc un **arbre couvrant de poids minimum** (ACM).

**Kruskal** le construit en une passe gloutonne :

1. trier les arêtes par poids **croissant** ;
2. au départ, chaque sommet forme sa propre composante ;
3. pour chaque arête, dans l’ordre : si ses deux extrémités sont dans des composantes **différentes**, la retenir et fusionner les deux composantes ; sinon, la rejeter (elle créerait un cycle) ;
4. s’arrêter dès que $n - 1$ arêtes sont retenues.

La complexité est dominée par le tri : $O(m \log m)$.
:::

:::definition[Arbre]
Un **arbre** est un graphe **connexe** et **sans cycle**. Pour un graphe à $n$ sommets, ces propriétés sont équivalentes :

1. il est connexe et sans cycle ;
2. il est connexe et a exactement $n - 1$ arêtes ;
3. il est sans cycle et a exactement $n - 1$ arêtes ;
4. entre deux sommets quelconques, il existe un **seul** chemin ;
5. retirer une arête le déconnecte en deux morceaux ; ajouter une arête crée exactement un cycle.
:::

:::theoreme[Propriété de la coupe]
Une **coupe** partage les sommets en deux groupes non vides. Pour toute coupe, l’arête de **poids minimal** qui la traverse appartient à un arbre couvrant minimum (en cas d’égalité, l’une d’elles). C’est ce qui garantit que le choix glouton de Kruskal donne un optimum, sans comparer tous les arbres possibles.
:::

## Kruskal sur le graphe du cours

On relie les 6 sites $A$ à $F$ du cours 1 : il faut exactement $5$ arêtes.

```graph title="Arbre couvrant minimum obtenu par Kruskal (poids 13)"
{
  "directed": false, "width": 580, "height": 250,
  "cutPath": "M 290 15 Q 275 125 290 240",
  "cutLabel": "Coupe {A, B, C} | {D, E, F}",
  "cutLabelX": 292, "cutLabelY": 16,
  "nodes": [
    { "id": "A", "x": 85, "y": 125, "tone": "accent" },
    { "id": "B", "x": 215, "y": 55, "tone": "accent" },
    { "id": "C", "x": 215, "y": 195, "tone": "accent" },
    { "id": "D", "x": 370, "y": 55, "tone": "green" },
    { "id": "E", "x": 370, "y": 195, "tone": "green" },
    { "id": "F", "x": 500, "y": 125, "tone": "green" }
  ],
  "edges": [
    { "from": "A", "to": "B", "weight": 4, "state": "rejected" },
    { "from": "A", "to": "C", "weight": 2, "state": "tree" },
    { "from": "B", "to": "C", "weight": 1, "state": "tree" },
    { "from": "B", "to": "D", "weight": 5, "state": "tree" },
    { "from": "C", "to": "D", "weight": 8, "state": "rejected" },
    { "from": "C", "to": "E", "weight": 10, "state": "rejected" },
    { "from": "D", "to": "E", "weight": 2, "state": "tree" },
    { "from": "D", "to": "F", "weight": 6, "state": "rejected" },
    { "from": "E", "to": "F", "weight": 3, "state": "tree" }
  ],
  "note": "Trois arêtes traversent la coupe : B–D (5), C–D (8) et C–E (10). La moins chère, B–D, est dans l’arbre."
}
```

| # | Arête | Poids | Composantes avant | Décision | Cumul |
|---:|---|---:|---|---|---:|
| 1 | $B - C$ | $1$ | $\{B\}$ et $\{C\}$ | retenue | $1$ |
| 2 | $A - C$ | $2$ | $\{A\}$ et $\{B, C\}$ | retenue | $3$ |
| 3 | $D - E$ | $2$ | $\{D\}$ et $\{E\}$ | retenue | $5$ |
| 4 | $E - F$ | $3$ | $\{D, E\}$ et $\{F\}$ | retenue | $8$ |
| 5 | $A - B$ | $4$ | déjà dans $\{A, B, C\}$ | rejetée : cycle $A - B - C$ | $8$ |
| 6 | $B - D$ | $5$ | $\{A, B, C\}$ et $\{D, E, F\}$ | retenue | $13$ |

: Exécution de Kruskal sur le graphe du cours

Cinq arêtes sont retenues ($n - 1$) : on s’arrête. $D - F$ (6), $C - D$ (8) et $C - E$ (10) n’ont même pas besoin d’être examinées, elles auraient toutes été rejetées.

L’arbre est $\{B - C,\ A - C,\ D - E,\ E - F,\ B - D\}$, de poids $1 + 2 + 2 + 3 + 5 = 13$ k€. Poser toutes les arêtes coûterait $41$ k€ : l’arbre fait économiser $28$ k€, environ $68\,\%$.

:::piege
On rejette $A - B$ (poids $4$) mais on accepte $B - D$ (poids $5$), plus chère. Ce n’est pas une contradiction : $A$ et $B$ sont déjà reliés par $C$ (le chemin $A - C - B$ coûte $3$), alors que $B - D$ est le seul moyen de rattacher $D$, $E$ et $F$.
:::

:::exam[Vérifier un résultat de Kruskal]
1. Le nombre d’arêtes vaut exactement $n - 1$.
2. Tous les sommets sont atteints.
3. Il n’y a aucun cycle : chaque arête retenue reliait deux composantes distinctes.

Si tous les poids sont distincts, l’ACM est unique ; avec des égalités, plusieurs arbres de même poids minimal peuvent exister. Un arbre couvrant ne peut pas être plus léger qu’un ACM : si vous trouvez plus petit, vous avez oublié un cycle.
:::

::::exercice[Reconnaître un arbre]
Un graphe connexe a 9 sommets et 8 arêtes. Est-ce un arbre ? Et un graphe à 9 sommets, 8 arêtes, qui contient un cycle ?

:::solution
Le premier, oui : connexe avec $n - 1 = 8$ arêtes, c’est un arbre (propriété 2).

Le second n’est pas un arbre, et il n’est même pas connexe : s’il l’était, avec $n - 1 = 8$ arêtes ce serait un arbre, donc sans cycle, ce qui contredit l’énoncé.
:::
::::

:::autoeval
1. Combien d’arêtes a un arbre couvrant d’un graphe connexe à 12 sommets ?
   - [ ] 12
   - [x] 11
   - [ ] Cela dépend des poids

   > Un arbre à $n$ sommets a toujours $n - 1$ arêtes.
2. Kruskal examine une arête dont les deux extrémités sont déjà dans la même composante. Que fait-il ?
   - [x] Il la rejette, car elle créerait un cycle
   - [ ] Il la retient si elle est moins chère que la précédente
   - [ ] Il fusionne les composantes

   > Deux sommets d’une même composante sont déjà reliés : l’arête fermerait un cycle.
3. Qu’est-ce qui garantit que le choix glouton de Kruskal est optimal ?
   - [ ] Le tri des arêtes
   - [x] La propriété de la coupe
   - [ ] Le fait que le graphe soit non orienté

   > L’arête la moins chère traversant une coupe appartient toujours à un ACM.
:::

```source title="Cours 2 · arbres et Kruskal"
assets/ro/cours/g2-p03-arbre.webp | Diapo 3 : définition d’un arbre et propriétés équivalentes
assets/ro/cours/g2-p06-coupe.webp | Diapo 6 : la propriété de la coupe
assets/ro/cours/g2-p07-kruskal-principe.webp | Diapo 7 : le principe de Kruskal
assets/ro/cours/g2-p10-kruskal-res.webp | Diapo 10 : Kruskal sur le graphe du cours (poids 13)
```
