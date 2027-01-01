---
id: ch6-vocabulaire-representation
title: Graphes, degrés et représentations
chapter: ch6
order: 1
updated: 2027-01-01
objectives:
  - Utiliser le vocabulaire des graphes (sommet, arête, arc, poids, chemin, cycle, connexité)
  - Appliquer le lemme des poignées de main
  - Choisir entre matrice et liste d’adjacence
sources:
  - Cours1-Théorie des graphes.pdf (diapos 7 à 24)
---

:::essentiel
Un **graphe** $G = (V, E)$ est formé d’un ensemble fini de **sommets** $V$ (on note $n = |V|$) et d’un ensemble de liens $E$ (on note $m = |E|$).

- **Non orienté** : les liens sont des **arêtes** $\{u, v\}$, sans sens (une route à double sens, un câble).
- **Orienté** : les liens sont des **arcs** $(u, v)$, de $u$ vers $v$ (un sens unique, une dépendance entre tâches).
- **Pondéré** : chaque lien porte un **poids** $w$ (une distance, une durée, un coût).
:::

## Degrés, chemins, cycles, connexité

:::definition[Degré et lemme des poignées de main]
Le **degré** $\deg(v)$ d’un sommet d’un graphe non orienté est le nombre d’arêtes qui le touchent. Chaque arête compte pour ses deux extrémités, donc

$$
\sum_{v \in V} \deg(v) = 2m
$$

**Conséquence** : le nombre de sommets de degré impair est toujours **pair**. Dans un graphe orienté, on distingue le degré sortant $d^+(u)$ et le degré entrant $d^-(u)$, avec $\sum d^+(u) = \sum d^-(u) = m$.
:::

- Un **chemin** (ou une chaîne, sans orientation) est une suite de sommets reliés deux à deux. Sa **longueur** est son nombre de liens ; son **poids** est la somme de leurs poids. Un chemin plus long peut être plus léger.
- Un **cycle** (un **circuit** s’il est orienté) est un chemin fermé qui ne repasse par aucun sommet intermédiaire.
- Un graphe non orienté est **connexe** si l’on peut aller de tout sommet à tout autre. Sinon, il se découpe en **composantes connexes**, et la distance entre deux composantes est infinie.

## Le graphe du cours

```graph title="Graphe du cours : n = 6 sommets, m = 9 arêtes"
{
  "directed": false, "width": 580, "height": 250,
  "nodes": [
    { "id": "A", "x": 85, "y": 125, "tone": "source", "badge": "deg 2" },
    { "id": "B", "x": 215, "y": 55, "badge": "deg 3" },
    { "id": "C", "x": 215, "y": 195, "badge": "deg 4", "badgePos": "bottom" },
    { "id": "D", "x": 370, "y": 55, "badge": "deg 4" },
    { "id": "E", "x": 370, "y": 195, "badge": "deg 3", "badgePos": "bottom" },
    { "id": "F", "x": 500, "y": 125, "tone": "green", "badge": "deg 2" }
  ],
  "edges": [
    { "from": "A", "to": "B", "weight": 4 }, { "from": "A", "to": "C", "weight": 2 },
    { "from": "B", "to": "C", "weight": 1 }, { "from": "B", "to": "D", "weight": 5 },
    { "from": "C", "to": "D", "weight": 8 }, { "from": "C", "to": "E", "weight": 10 },
    { "from": "D", "to": "E", "weight": 2 }, { "from": "D", "to": "F", "weight": 6 },
    { "from": "E", "to": "F", "weight": 3 }
  ],
  "note": "La somme des degrés vaut 2 + 3 + 4 + 4 + 3 + 2 = 18 = 2 × 9."
}
```

:::exemple[Longueur ou poids ?]
Dans ce graphe, le chemin $A - B - D$ a une longueur de $2$ et un poids de $4 + 5 = 9$. Le chemin $A - C - B - D$ est plus long (longueur $3$) mais plus léger : $2 + 1 + 5 = 8$. Les algorithmes de plus court chemin cherchent le **poids** minimal, pas le nombre d’arêtes.
:::

## Représenter un graphe en machine

| Critère | Matrice d’adjacence ($n \times n$) | Liste d’adjacence |
|---|---|---|
| Mémoire | $O(n^2)$ | $O(n + m)$ |
| Tester si $(u, v)$ existe | $O(1)$ : lire $M[u][v]$ | $O(\deg u)$ |
| Parcourir les voisins de $u$ | $O(n)$ : toute la ligne | $O(\deg u)$ |
| Graphe non orienté | matrice symétrique | chaque arête dans deux listes |
| À choisir pour | graphe **dense** ($m$ proche de $n^2$) | graphe **creux** ($m$ bien plus petit que $n^2$) |

: Comparaison des deux représentations

Les réseaux réels (routes, réseaux informatiques) sont presque toujours creux : la liste d’adjacence est alors le bon choix, en particulier pour Dijkstra.

:::piege
Le lemme des poignées de main compte chaque arête **deux fois**. Si vous trouvez une somme des degrés impaire, vous avez fait une erreur de comptage : elle est toujours paire.
:::

::::exercice[Degrés et connexité]
Un graphe non orienté a $7$ sommets de degrés $3, 3, 2, 2, 2, 1, 1$. Combien a-t-il d’arêtes ? Peut-il exister un graphe dont les degrés sont $3, 3, 2, 1$ ?

:::solution
La somme des degrés vaut $3 + 3 + 2 + 2 + 2 + 1 + 1 = 14 = 2m$, donc $m = 7$.

Pour $3, 3, 2, 1$, la somme vaut $9$, qui est impaire : c’est impossible, puisque la somme des degrés vaut toujours $2m$ (on retrouve aussi qu’il y aurait trois sommets de degré impair).
:::
::::

:::autoeval
1. Un graphe non orienté a 10 arêtes. Que vaut la somme des degrés ?
   - [ ] 10
   - [x] 20
   - [ ] On ne peut pas savoir sans le dessin

   > Chaque arête touche deux sommets : $\sum \deg(v) = 2m = 20$.
2. Pour un réseau routier de 100 000 carrefours et 250 000 routes, quelle représentation choisir ?
   - [ ] La matrice d’adjacence
   - [x] La liste d’adjacence

   > Le graphe est très creux : la matrice aurait $10^{10}$ cases presque toutes vides, la liste tient en $O(n + m)$.
3. Un graphe a 5 sommets de degré impair. C’est :
   - [ ] possible si le graphe est orienté
   - [x] impossible pour un graphe non orienté
   - [ ] possible si le graphe n’est pas connexe

   > Le nombre de sommets de degré impair est toujours pair.
:::

```source title="Cours 1 · définitions, degrés, représentations"
assets/ro/cours/g1-p07-definition.webp | Diapo 7 : définition G = (V, E) et graphe du cours
assets/ro/cours/g1-p09-degre.webp | Diapo 9 : degrés et lemme des poignées de main
assets/ro/cours/g1-p10-oriente.webp | Diapo 10 : graphes orientés, degrés sortant et entrant
assets/ro/cours/g1-p15-connexite.webp | Diapo 15 : connexité et composantes connexes
assets/ro/cours/g1-p21-matrice.webp | Diapo 21 : matrice d’adjacence du graphe pondéré
assets/ro/cours/g1-p24-matrice-vs-liste.webp | Diapo 24 : matrice ou liste d’adjacence
```
