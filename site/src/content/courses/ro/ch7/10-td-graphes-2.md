---
id: td-graphes2-td-examen
title: TD Graphes 2 · Bellman-Ford et Kruskal
chapter: ch7
order: 10
kind: td
updated: 2027-01-01
objectives:
  - Dérouler Bellman-Ford avec un arc négatif et un ordre de relâchement imposé
  - Appliquer Kruskal et présenter le tableau d’exécution
sources:
  - TD 2 GRAPHES.pdf (énoncé, scan)
  - TD 2 GRAPHES corr.pdf
---

:::enonce[Exercice 1 · Bellman-Ford]
Appliquez Bellman-Ford depuis $S$ au graphe orienté ci-dessous. À chaque passe, les arcs sont relâchés **dans cet ordre** : $C \to D$, $B \to C$, $A \to C$, $A \to B$, $S \to B$, $S \to A$.

```graph title="Graphe orienté de l’exercice 1"
{
  "directed": true, "width": 580, "height": 240,
  "nodes": [
    { "id": "S", "x": 65, "y": 120, "tone": "source" }, { "id": "A", "x": 205, "y": 48 },
    { "id": "B", "x": 205, "y": 192 }, { "id": "C", "x": 365, "y": 120 }, { "id": "D", "x": 510, "y": 120, "tone": "target" }
  ],
  "edges": [
    { "from": "S", "to": "A", "weight": 5 }, { "from": "S", "to": "B", "weight": 8 },
    { "from": "A", "to": "B", "weight": -2 }, { "from": "A", "to": "C", "weight": 4 },
    { "from": "B", "to": "C", "weight": 3 }, { "from": "C", "to": "D", "weight": 2 }
  ]
}
```

1. Combien de passes de relâchement faut-il prévoir au maximum ? Donnez les distances à la fin de chaque passe.
2. Donnez le plus court chemin de $S$ à $D$ et son poids.
:::

:::correction
**1.** Le graphe a $n = 5$ sommets : au plus $n - 1 = 4$ passes, puis une passe de vérification.

| Fin de passe | $S$ | $A$ | $B$ | $C$ | $D$ | Mises à jour |
|---|---:|---:|---:|---:|---:|---|
| départ | $0$ | $\infty$ | $\infty$ | $\infty$ | $\infty$ | |
| 1 | $0$ | $5$ | $8$ | $\infty$ | $\infty$ | $S \to B$ ($8$), $S \to A$ ($5$) |
| 2 | $0$ | $5$ | $3$ | $9$ | $\infty$ | $A \to C$ ($5 + 4$), $A \to B$ ($5 - 2$) |
| 3 | $0$ | $5$ | $3$ | $6$ | $11$ | $C \to D$ ($9 + 2$), $B \to C$ ($3 + 3$) |
| 4 | $0$ | $5$ | $3$ | $6$ | $8$ | $C \to D$ ($6 + 2$) |
| 5 (vérification) | $0$ | $5$ | $3$ | $6$ | $8$ | aucune : pas de cycle négatif |

: Distances à la fin de chaque passe

Les arcs sont relâchés dans l’ordre inverse du chemin optimal : chaque passe ne fait avancer la bonne distance que d’un sommet, d’où les 4 passes.

**2.** Le plus court chemin est $S \to A \to B \to C \to D$, de poids $5 - 2 + 3 + 2 = 8$.

```graph title="Plus court chemin de S à D (poids 8)"
{
  "directed": true, "width": 580, "height": 240,
  "nodes": [
    { "id": "S", "x": 65, "y": 120, "tone": "source", "badge": "0" },
    { "id": "A", "x": 205, "y": 48, "tone": "done", "badge": "5" },
    { "id": "B", "x": 205, "y": 192, "tone": "done", "badge": "3", "badgePos": "bottom" },
    { "id": "C", "x": 365, "y": 120, "tone": "done", "badge": "6" },
    { "id": "D", "x": 510, "y": 120, "tone": "target", "badge": "8" }
  ],
  "edges": [
    { "from": "S", "to": "A", "weight": 5, "state": "path" }, { "from": "S", "to": "B", "weight": 8 },
    { "from": "A", "to": "B", "weight": -2, "state": "path" }, { "from": "A", "to": "C", "weight": 4 },
    { "from": "B", "to": "C", "weight": 3, "state": "path" }, { "from": "C", "to": "D", "weight": 2, "state": "path" }
  ]
}
```
:::

:::enonce[Exercice 2 · Algorithme de Kruskal]
Le graphe ci-dessous représente 7 sites ($A$ à $G$). Le poids d’une arête est le coût d’installation d’une liaison, en k€. On veut relier tous les sites au coût total minimal.

```graph title="Graphe de l’exercice 2 (coûts en k€)"
{
  "directed": false, "width": 580, "height": 260,
  "nodes": [
    { "id": "A", "x": 75, "y": 115 }, { "id": "B", "x": 225, "y": 42 }, { "id": "C", "x": 425, "y": 42 },
    { "id": "D", "x": 155, "y": 212 }, { "id": "E", "x": 345, "y": 122 }, { "id": "F", "x": 270, "y": 224 },
    { "id": "G", "x": 480, "y": 216 }
  ],
  "edges": [
    { "from": "A", "to": "B", "weight": 7 }, { "from": "A", "to": "D", "weight": 5 }, { "from": "B", "to": "D", "weight": 9 },
    { "from": "B", "to": "C", "weight": 8 }, { "from": "B", "to": "E", "weight": 7 }, { "from": "C", "to": "E", "weight": 5 },
    { "from": "D", "to": "E", "weight": 15 }, { "from": "D", "to": "F", "weight": 6 }, { "from": "E", "to": "F", "weight": 8 },
    { "from": "F", "to": "G", "weight": 11 }, { "from": "E", "to": "G", "weight": 9 }
  ]
}
```

1. Listez les 11 arêtes par poids croissant.
2. Appliquez Kruskal : tableau avec le numéro, l’arête, le poids, les composantes avant l’arête, la décision et le poids cumulé.
3. Donnez les arêtes de l’arbre couvrant minimum et son poids total. Vérifiez qu’il comporte $n - 1$ arêtes.

Indice : au départ, les composantes sont $\{A\}\ \{B\}\ \{C\}\ \{D\}\ \{E\}\ \{F\}\ \{G\}$. Une arête est rejetée si ses deux extrémités sont déjà dans la même composante.
:::

:::correction
**1.** $AD$ (5), $CE$ (5), $DF$ (6), $AB$ (7), $BE$ (7), $BC$ (8), $EF$ (8), $BD$ (9), $EG$ (9), $FG$ (11), $DE$ (15).

**2.**

| # | Arête | Poids | Composantes avant | Décision | Cumul |
|---:|---|---:|---|---|---:|
| 1 | $A - D$ | $5$ | $\{A\}$, $\{D\}$ | retenue | $5$ |
| 2 | $C - E$ | $5$ | $\{C\}$, $\{E\}$ | retenue | $10$ |
| 3 | $D - F$ | $6$ | $\{A, D\}$, $\{F\}$ | retenue | $16$ |
| 4 | $A - B$ | $7$ | $\{A, D, F\}$, $\{B\}$ | retenue | $23$ |
| 5 | $B - E$ | $7$ | $\{A, B, D, F\}$, $\{C, E\}$ | retenue | $30$ |
| 6 | $B - C$ | $8$ | même composante | rejetée | $30$ |
| 7 | $E - F$ | $8$ | même composante | rejetée | $30$ |
| 8 | $B - D$ | $9$ | même composante | rejetée | $30$ |
| 9 | $E - G$ | $9$ | $\{A, \dots, F\}$, $\{G\}$ | retenue | $39$ |

: Exécution de Kruskal

Six arêtes sont retenues : on s’arrête ($FG$ et $DE$ ne sont pas examinées).

**3.** L’arbre couvrant minimum est $\{AD, CE, DF, AB, BE, EG\}$, de poids $5 + 5 + 6 + 7 + 7 + 9 = 39$ k€, avec $6 = n - 1$ arêtes.

```graph title="Arbre couvrant minimum (39 k€)"
{
  "directed": false, "width": 580, "height": 260,
  "nodes": [
    { "id": "A", "x": 75, "y": 115, "tone": "accent" }, { "id": "B", "x": 225, "y": 42, "tone": "accent" },
    { "id": "C", "x": 425, "y": 42, "tone": "accent" }, { "id": "D", "x": 155, "y": 212, "tone": "accent" },
    { "id": "E", "x": 345, "y": 122, "tone": "accent" }, { "id": "F", "x": 270, "y": 224, "tone": "accent" },
    { "id": "G", "x": 480, "y": 216, "tone": "accent" }
  ],
  "edges": [
    { "from": "A", "to": "D", "weight": 5, "state": "tree" }, { "from": "C", "to": "E", "weight": 5, "state": "tree" },
    { "from": "D", "to": "F", "weight": 6, "state": "tree" }, { "from": "A", "to": "B", "weight": 7, "state": "tree" },
    { "from": "B", "to": "E", "weight": 7, "state": "tree" }, { "from": "B", "to": "C", "weight": 8, "state": "rejected" },
    { "from": "E", "to": "F", "weight": 8, "state": "rejected" }, { "from": "B", "to": "D", "weight": 9, "state": "rejected" },
    { "from": "E", "to": "G", "weight": 9, "state": "tree" }, { "from": "F", "to": "G", "weight": 11, "state": "rejected" },
    { "from": "D", "to": "E", "weight": 15, "state": "rejected" }
  ]
}
```
:::

:::autoeval
1. Dans l’exercice 1, pourquoi faut-il les 4 passes ?
   - [x] L’ordre imposé relâche les arcs à l’envers du chemin optimal : chaque passe n’avance que d’un sommet
   - [ ] Parce que l’arc $A \to B$ est négatif
   - [ ] Parce qu’il y a un cycle négatif

   > Avec un ordre favorable, une seule passe aurait suffi ; l’ordre défavorable montre pourquoi on prévoit $n - 1$ passes.
2. Dans l’exercice 2, pourquoi $B - C$ (8) est-elle rejetée ?
   - [ ] Parce qu’elle est plus chère que $B - E$
   - [x] Parce que $B$ et $C$ sont déjà reliés ($B - E - C$) : elle fermerait un cycle
   - [ ] Parce qu’on a déjà 6 arêtes

   > Après l’étape 5, $B$ et $C$ sont dans la même composante.
:::

```source title="TD 2 Graphes · énoncé et correction officiels"
assets/ro/tds/tdg2-enonce-p1.webp | Énoncé, page 1 : exercice 1 (Bellman-Ford)
assets/ro/tds/tdg2-enonce-p2.webp | Énoncé, page 2 : exercice 2 (Kruskal)
assets/ro/tds/tdg2-corr-p1.webp | Correction, page 1 : les passes de Bellman-Ford
assets/ro/tds/tdg2-corr-p3.webp | Correction, page 3 : tri des arêtes et tableau de Kruskal
```
