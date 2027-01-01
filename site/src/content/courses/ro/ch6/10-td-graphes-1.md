---
id: td-graphes1-td-examen
title: TD Graphes 1 · Vocabulaire, relâchement et Dijkstra
chapter: ch6
order: 10
kind: td
updated: 2027-01-01
objectives:
  - Analyser un graphe (degrés, chemins, cycles, composantes connexes)
  - Relâcher un arc dans tous les cas particuliers
  - Dérouler Dijkstra et reconstruire l’arbre des plus courts chemins
sources:
  - TD1 GRAPHES.pdf
  - TD1 GRAPHES corr.pdf
---

:::enonce[Exercice 1 · Vocabulaire des graphes]
On considère le graphe non orienté $G$ ci-dessous.

```graph title="Graphe G de l’exercice 1"
{
  "directed": false, "width": 580, "height": 230,
  "nodes": [
    { "id": "a", "x": 65, "y": 95 }, { "id": "b", "x": 165, "y": 42 }, { "id": "c", "x": 165, "y": 148 },
    { "id": "d", "x": 280, "y": 95 }, { "id": "e", "x": 390, "y": 95 }, { "id": "f", "x": 500, "y": 42 },
    { "id": "g", "x": 500, "y": 148 }, { "id": "h", "x": 120, "y": 202 }, { "id": "i", "x": 240, "y": 202 }
  ],
  "edges": [
    { "from": "a", "to": "b" }, { "from": "a", "to": "c" }, { "from": "b", "to": "c" },
    { "from": "b", "to": "d" }, { "from": "c", "to": "d" }, { "from": "d", "to": "e" },
    { "from": "e", "to": "f" }, { "from": "e", "to": "g" }, { "from": "f", "to": "g" },
    { "from": "h", "to": "i" }
  ]
}
```

1. Donnez le nombre de sommets $n$ et le nombre d’arêtes $m$.
2. Donnez le degré de chaque sommet et vérifiez que leur somme vaut $2m$.
3. Quels sont les voisins de $d$ ?
4. Donnez un chemin de $a$ à $g$. Quelle est sa longueur ?
5. Citez un cycle passant par $e$.
6. Le graphe est-il connexe ? Sinon, donnez ses composantes connexes.
7. Combien de sommets ont un degré impair ? Ce nombre pouvait-il être impair ?
:::

:::correction
1. $n = 9$ et $m = 10$.
2. Degrés :

   | $a$ | $b$ | $c$ | $d$ | $e$ | $f$ | $g$ | $h$ | $i$ |
   |---:|---:|---:|---:|---:|---:|---:|---:|---:|
   | 2 | 3 | 3 | 3 | 3 | 2 | 2 | 1 | 1 |

   Leur somme vaut $20 = 2m$.
3. Les voisins de $d$ sont $b$, $c$ et $e$.
4. Par exemple $a - c - d - e - g$ (ou $a - b - d - e - g$), de longueur $4$. La correction officielle écrit $a - c - d - e - f$, qui s’arrête en $f$ : c’est une coquille.
5. $e - f - g - e$.
6. Non : il a deux composantes connexes, $\{a, b, c, d, e, f, g\}$ et $\{h, i\}$.
7. Six sommets ont un degré impair ($b$, $c$, $d$, $e$, $h$, $i$). Ce nombre est toujours pair, puisque la somme des degrés vaut $2m$.
:::

:::enonce[Exercice 2 · Le relâchement]
Pour chaque ligne, relâchez l’arc $(u, v)$ : calculez $\text{dist}[u] + w$, dites s’il y a mise à jour et donnez la nouvelle valeur de $\text{dist}[v]$. On ne met à jour que si $\text{dist}[u] + w$ est **strictement** inférieur à $\text{dist}[v]$.

| $\text{dist}[u]$ | $w$ | $\text{dist}[v]$ avant |
|---:|---:|---:|
| $0$ | $5$ | $\infty$ |
| $4$ | $3$ | $6$ |
| $4$ | $3$ | $7$ |
| $10$ | $-2$ | $9$ |
| $\infty$ | $1$ | $5$ |
| $6$ | $0$ | $6$ |
:::

:::correction
| $\text{dist}[u] + w$ | Mise à jour ? | $\text{dist}[v]$ après |
|---:|---|---:|
| $5$ | oui | $5$ |
| $7$ | non | $6$ |
| $7$ | non (égalité) | $7$ |
| $8$ | oui | $8$ |
| $\infty$ | non | $5$ |
| $6$ | non (égalité) | $6$ |
:::

:::enonce[Exercice 3 · L’algorithme de Dijkstra]
Appliquez Dijkstra au graphe non orienté ci-dessous, avec $S$ pour source.

```graph title="Graphe de l’exercice 3"
{
  "directed": false, "width": 600, "height": 240,
  "nodes": [
    { "id": "S", "x": 65, "y": 120, "tone": "source" }, { "id": "A", "x": 185, "y": 48 }, { "id": "B", "x": 185, "y": 192 },
    { "id": "C", "x": 330, "y": 48 }, { "id": "D", "x": 330, "y": 192 }, { "id": "E", "x": 455, "y": 100 },
    { "id": "T", "x": 545, "y": 168, "tone": "target" }
  ],
  "edges": [
    { "from": "S", "to": "A", "weight": 4 }, { "from": "S", "to": "B", "weight": 2 }, { "from": "A", "to": "B", "weight": 1 },
    { "from": "A", "to": "C", "weight": 5 }, { "from": "B", "to": "D", "weight": 8 }, { "from": "C", "to": "D", "weight": 2 },
    { "from": "C", "to": "E", "weight": 6 }, { "from": "D", "to": "E", "weight": 3 }, { "from": "D", "to": "T", "weight": 7 },
    { "from": "E", "to": "T", "weight": 2 }
  ]
}
```

1. Remplissez le tableau d’exécution : à chaque ligne, le sommet traité puis les distances provisoires après relâchement (✓ sur une distance définitive).
2. Donnez la distance de $S$ à chaque sommet, puis le plus court chemin de $S$ à $T$ et son poids (avec $\text{pred}$).
3. Dans quel ordre les sommets sont-ils traités ? Que remarquez-vous sur les distances définitives ?
4. Quelles arêtes forment l’arbre des plus courts chemins ? Combien y en a-t-il, et pourquoi ?
:::

:::correction
**1. Tableau d’exécution.**

| Étape | Traité | $S$ | $A$ | $B$ | $C$ | $D$ | $E$ | $T$ |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 0 | | $0$ | $\infty$ | $\infty$ | $\infty$ | $\infty$ | $\infty$ | $\infty$ |
| 1 | $S$ | $0$ ✓ | $4$ | $2$ | $\infty$ | $\infty$ | $\infty$ | $\infty$ |
| 2 | $B$ | $0$ ✓ | $3$ | $2$ ✓ | $\infty$ | $10$ | $\infty$ | $\infty$ |
| 3 | $A$ | $0$ ✓ | $3$ ✓ | $2$ ✓ | $8$ | $10$ | $\infty$ | $\infty$ |
| 4 | $C$ | $0$ ✓ | $3$ ✓ | $2$ ✓ | $8$ ✓ | $10$ | $14$ | $\infty$ |
| 5 | $D$ | $0$ ✓ | $3$ ✓ | $2$ ✓ | $8$ ✓ | $10$ ✓ | $13$ | $17$ |
| 6 | $E$ | $0$ ✓ | $3$ ✓ | $2$ ✓ | $8$ ✓ | $10$ ✓ | $13$ ✓ | $15$ |
| 7 | $T$ | $0$ ✓ | $3$ ✓ | $2$ ✓ | $8$ ✓ | $10$ ✓ | $13$ ✓ | $15$ ✓ |

À l’étape 4, relâcher $C - D$ donne $8 + 2 = 10$, égal à $\text{dist}[D]$ : pas de mise à jour, $\text{pred}[D]$ reste $B$.

**2.** Distances : $S\,0$, $A\,3$, $B\,2$, $C\,8$, $D\,10$, $E\,13$, $T\,15$. En remontant, $\text{pred}[T] = E$, $\text{pred}[E] = D$, $\text{pred}[D] = B$, $\text{pred}[B] = S$ : le chemin est $S \to B \to D \to E \to T$, de poids $2 + 8 + 3 + 2 = 15$.

**3.** Ordre de traitement : $S(0)$, $B(2)$, $A(3)$, $C(8)$, $D(10)$, $E(13)$, $T(15)$. Les distances définitives sont **croissantes**, ce qui est toujours le cas avec des poids positifs.

**4.** L’arbre est formé des arêtes $SB$, $BA$, $AC$, $BD$, $DE$ et $ET$, soit $n - 1 = 6$ arêtes : chaque sommet autre que $S$ a exactement un prédécesseur.

```graph title="Arbre des plus courts chemins depuis S"
{
  "directed": false, "width": 600, "height": 240,
  "nodes": [
    { "id": "S", "x": 65, "y": 120, "tone": "source", "badge": "0" },
    { "id": "A", "x": 185, "y": 48, "tone": "done", "badge": "3" },
    { "id": "B", "x": 185, "y": 192, "tone": "done", "badge": "2", "badgePos": "bottom" },
    { "id": "C", "x": 330, "y": 48, "tone": "done", "badge": "8" },
    { "id": "D", "x": 330, "y": 192, "tone": "done", "badge": "10", "badgePos": "bottom" },
    { "id": "E", "x": 455, "y": 100, "tone": "done", "badge": "13" },
    { "id": "T", "x": 545, "y": 168, "tone": "target", "badge": "15" }
  ],
  "edges": [
    { "from": "S", "to": "A", "weight": 4, "state": "rejected" }, { "from": "S", "to": "B", "weight": 2, "state": "path" },
    { "from": "A", "to": "B", "weight": 1, "state": "path" }, { "from": "A", "to": "C", "weight": 5, "state": "path" },
    { "from": "B", "to": "D", "weight": 8, "state": "path" }, { "from": "C", "to": "D", "weight": 2, "state": "rejected" },
    { "from": "C", "to": "E", "weight": 6, "state": "rejected" }, { "from": "D", "to": "E", "weight": 3, "state": "path" },
    { "from": "D", "to": "T", "weight": 7, "state": "rejected" }, { "from": "E", "to": "T", "weight": 2, "state": "path" }
  ],
  "note": "D est atteint en 10 par B (2 + 8) comme par C (8 + 2) : l’égalité ne déclenche pas de mise à jour, pred[D] reste B."
}
```
:::

:::autoeval
1. Dans l’exercice 3, pourquoi $\text{pred}[D]$ reste-t-il $B$ à l’étape 4 ?
   - [x] Le chemin par $C$ donne aussi $10$, et le relâchement exige une amélioration stricte
   - [ ] Parce que $D$ est déjà traité
   - [ ] Parce que l’arête $C - D$ est plus lourde que $B - D$

   > $8 + 2 = 10$ n’est pas strictement inférieur à $10$.
2. Combien d’arêtes a l’arbre des plus courts chemins d’un graphe connexe à $n$ sommets ?
   - [ ] $n$
   - [x] $n - 1$
   - [ ] $m$

   > Chaque sommet sauf la source a un unique prédécesseur.
:::

```source title="TD 1 Graphes · énoncé et correction officiels"
assets/ro/tds/tdg1-enonce-p1.webp | Énoncé, page 1 : exercices 1 et 2
assets/ro/tds/tdg1-enonce-p2.webp | Énoncé, page 2 : exercice 3
assets/ro/tds/tdg1-corr-p2.webp | Correction, page 2 : relâchement et tableau de Dijkstra
```
