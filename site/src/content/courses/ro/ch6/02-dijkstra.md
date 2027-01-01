---
id: ch6-dijkstra
title: Relâchement et algorithme de Dijkstra
chapter: ch6
order: 2
updated: 2027-01-01
objectives:
  - Appliquer l’opération de relâchement d’un arc
  - Dérouler Dijkstra et reconstruire un plus court chemin avec pred
  - Expliquer pourquoi Dijkstra échoue avec un poids négatif
sources:
  - Cours1-Théorie des graphes.pdf (diapos 28 à 45)
---

:::essentiel
Pour chaque sommet $v$, on tient deux valeurs :

- $\text{dist}[v]$, la meilleure distance connue depuis la source $s$ ($0$ pour $s$, $\infty$ au départ pour les autres) ;
- $\text{pred}[v]$, le sommet qui précède $v$ sur ce meilleur chemin. En remontant les $\text{pred}$ depuis l’arrivée, on reconstruit le chemin.

L’opération de base est le **relâchement** de l’arc $(u, v)$ de poids $w$ :

$$
\text{si } \text{dist}[u] + w < \text{dist}[v] \quad\text{alors}\quad \text{dist}[v] \leftarrow \text{dist}[u] + w \;\text{ et }\; \text{pred}[v] \leftarrow u
$$

L’inégalité est **stricte** : en cas d’égalité, ou si $\text{dist}[u] = \infty$, on ne change rien.
:::

## L’algorithme

Dijkstra ne fonctionne que si **tous les poids sont positifs ou nuls**.

1. $\text{dist}[s] = 0$, $\text{dist}[v] = \infty$ pour les autres ; aucun sommet n’est traité.
2. Tant qu’il reste des sommets non traités :
   - choisir le sommet non traité $u$ de **plus petite** distance provisoire : sa distance devient **définitive** ;
   - relâcher chaque arête de $u$ vers un voisin non traité.

:::intuition
Imaginez une goutte d’encre qui s’étale depuis la source : elle atteint les sommets dans l’ordre de leur distance. Quand un sommet est atteint, aucun chemin ne peut plus l’atteindre plus tôt, puisque tous les autres passent par des sommets plus lointains et que les poids sont positifs.
:::

## Déroulé sur le graphe du cours (source $A$)

| Étape | Traité | $A$ | $B$ | $C$ | $D$ | $E$ | $F$ |
|---:|---|---:|---:|---:|---:|---:|---:|
| 0 | | $0$ | $\infty$ | $\infty$ | $\infty$ | $\infty$ | $\infty$ |
| 1 | $A$ | $0$ ✓ | $4$ | $2$ | $\infty$ | $\infty$ | $\infty$ |
| 2 | $C$ | $0$ ✓ | $3$ | $2$ ✓ | $10$ | $12$ | $\infty$ |
| 3 | $B$ | $0$ ✓ | $3$ ✓ | $2$ ✓ | $8$ | $12$ | $\infty$ |
| 4 | $D$ | $0$ ✓ | $3$ ✓ | $2$ ✓ | $8$ ✓ | $10$ | $14$ |
| 5 | $E$ | $0$ ✓ | $3$ ✓ | $2$ ✓ | $8$ ✓ | $10$ ✓ | $13$ |
| 6 | $F$ | $0$ ✓ | $3$ ✓ | $2$ ✓ | $8$ ✓ | $10$ ✓ | $13$ ✓ |

: Une ligne par sommet traité ; ✓ marque une distance définitive

Par exemple, à l’étape 2, $C$ est traité : relâcher $C - B$ donne $2 + 1 = 3 < 4$, donc $\text{dist}[B] = 3$ et $\text{pred}[B] = C$.

```graph title="Arbre des plus courts chemins depuis A"
{
  "directed": false, "width": 580, "height": 250,
  "nodes": [
    { "id": "A", "x": 85, "y": 125, "tone": "source", "badge": "0" },
    { "id": "B", "x": 215, "y": 55, "tone": "done", "badge": "3" },
    { "id": "C", "x": 215, "y": 195, "tone": "done", "badge": "2", "badgePos": "bottom" },
    { "id": "D", "x": 370, "y": 55, "tone": "done", "badge": "8" },
    { "id": "E", "x": 370, "y": 195, "tone": "done", "badge": "10", "badgePos": "bottom" },
    { "id": "F", "x": 500, "y": 125, "tone": "target", "badge": "13" }
  ],
  "edges": [
    { "from": "A", "to": "B", "weight": 4, "state": "rejected" },
    { "from": "A", "to": "C", "weight": 2, "state": "path" },
    { "from": "B", "to": "C", "weight": 1, "state": "path" },
    { "from": "B", "to": "D", "weight": 5, "state": "path" },
    { "from": "C", "to": "D", "weight": 8, "state": "rejected" },
    { "from": "C", "to": "E", "weight": 10, "state": "rejected" },
    { "from": "D", "to": "E", "weight": 2, "state": "path" },
    { "from": "D", "to": "F", "weight": 6, "state": "rejected" },
    { "from": "E", "to": "F", "weight": 3, "state": "path" }
  ],
  "note": "Plus court chemin de A à F : A, C, B, D, E, F, de poids 2 + 1 + 5 + 2 + 3 = 13. L’arbre a n − 1 = 5 arêtes."
}
```

**Reconstruction.** $\text{pred}[F] = E$, $\text{pred}[E] = D$, $\text{pred}[D] = B$, $\text{pred}[B] = C$, $\text{pred}[C] = A$ : le chemin est $A - C - B - D - E - F$, de poids $13$. Les sommets ont été traités dans l’ordre $A(0), C(2), B(3), D(8), E(10), F(13)$ : les distances définitives sont **croissantes**. Une seule exécution donne le plus court chemin de $A$ vers **tous** les sommets.

## Complexité

- Avec une recherche du minimum dans un tableau : $O(n^2)$, adapté aux graphes denses.
- Avec une file de priorité (tas binaire) et une liste d’adjacence : $O((n + m)\log n)$, adapté aux graphes creux.

## La limite : les poids négatifs

:::exemple[Contre-exemple du cours]
Graphe orienté : $S \to A$ ($2$), $S \to B$ ($3$), $B \to A$ ($-2$).

1. On traite $S$ : $\text{dist}[A] = 2$ et $\text{dist}[B] = 3$.
2. On traite $A$ (distance $2$), qui devient **définitive**.
3. On traite $B$ : relâcher $B \to A$ donne $3 - 2 = 1 < 2$, mais $A$ est déjà traité, l’amélioration est ignorée.

Dijkstra répond $\text{dist}[A] = 2$, alors que le chemin $S \to B \to A$ pèse $1$. L’algorithme fige un sommet trop tôt.
:::

:::piege
« Il suffit d’ajouter une constante à tous les poids pour les rendre positifs » est **faux**. Avec $+2$ : $S \to A = 4$, $S \to B = 5$, $B \to A = 0$. Le chemin $S \to B \to A$ pèse alors $5$ et perd contre $S \to A$ ($4$). Le classement des chemins change, car les chemins à plus d’arcs sont davantage pénalisés. Pour les poids négatifs, on utilise **Bellman-Ford**.
:::

::::exercice[Relâcher des arcs (TD 1 Graphes, exercice 2)]
Pour chaque ligne, faut-il mettre $\text{dist}[v]$ à jour ?

| $\text{dist}[u]$ | $w$ | $\text{dist}[v]$ avant |
|---:|---:|---:|
| $0$ | $5$ | $\infty$ |
| $4$ | $3$ | $6$ |
| $4$ | $3$ | $7$ |
| $10$ | $-2$ | $9$ |
| $\infty$ | $1$ | $5$ |
| $6$ | $0$ | $6$ |

:::solution
| $\text{dist}[u] + w$ | Mise à jour ? | $\text{dist}[v]$ après |
|---:|---|---:|
| $5$ | oui : $5 < \infty$ | $5$ |
| $7$ | non : $7 > 6$ | $6$ |
| $7$ | non : égalité, pas strictement plus petit | $7$ |
| $8$ | oui : $8 < 9$ | $8$ |
| $\infty$ | non : $\infty + 1 = \infty$ | $5$ |
| $6$ | non : égalité | $6$ |
:::
::::

:::autoeval
1. $\text{dist}[u] = 5$, $w = 2$ et $\text{dist}[v] = 7$. Que fait le relâchement ?
   - [ ] $\text{dist}[v]$ devient $7$ et $\text{pred}[v] = u$
   - [x] Rien : $5 + 2 = 7$ n’est pas strictement plus petit que $7$
   - [ ] $\text{dist}[v]$ devient $5$

   > La mise à jour exige une inégalité stricte.
2. Pourquoi Dijkstra peut-il rendre une distance définitive dès qu’un sommet est choisi ?
   - [x] Parce que tous les poids sont positifs : passer par un sommet plus lointain ne peut pas raccourcir le chemin
   - [ ] Parce qu’il teste tous les chemins possibles
   - [ ] Parce que le graphe est non orienté

   > Avec des poids positifs, tout autre chemin passe par des sommets au moins aussi éloignés.
3. Le graphe contient un arc de poids $-1$. Que faire ?
   - [ ] Ajouter $1$ à tous les poids, puis appliquer Dijkstra
   - [x] Utiliser Bellman-Ford
   - [ ] Supprimer l’arc négatif

   > Ajouter une constante change le classement des chemins ; Bellman-Ford accepte les poids négatifs.
:::

```source title="Cours 1 · relâchement et Dijkstra"
assets/ro/cours/g1-p30-relachement.webp | Diapo 30 : le relâchement d’un arc
assets/ro/cours/g1-p34-dijkstra-algo.webp | Diapo 34 : l’algorithme de Dijkstra
assets/ro/cours/g1-p42-dijkstra-res.webp | Diapo 42 : résultat et reconstruction du chemin
assets/ro/cours/g1-p43-dijkstra-neg.webp | Diapo 43 : pourquoi les poids négatifs cassent Dijkstra
```
