---
id: ch6-bellman-ford
title: Poids négatifs et algorithme de Bellman-Ford
chapter: ch6
order: 3
updated: 2027-01-01
objectives:
  - Distinguer un poids négatif d’un cycle de poids négatif
  - Dérouler Bellman-Ford passe par passe et conclure avec la passe de vérification
  - Choisir entre Dijkstra et Bellman-Ford
sources:
  - Cours1-Théorie des graphes.pdf (diapos 46 à 58)
---

:::essentiel
Des poids négatifs apparaissent naturellement : une subvention, une remise, une descente qui recharge une batterie. Un poids négatif **isolé** ne pose aucun problème. Le vrai danger est le **cycle de poids négatif** (ou absorbant) : un circuit dont la somme des poids est strictement négative. En le parcourant encore et encore, le poids baisse sans fin, et il n’existe plus de plus court chemin.

**Bellman-Ford** ne fige aucun sommet : il relâche **tous les arcs**, pendant $n - 1$ passes (un chemin simple a au plus $n - 1$ arcs), puis fait une **passe de vérification** :

- si aucune distance ne change, toutes les distances sont optimales ;
- si une distance baisse encore, il existe un cycle de poids négatif accessible depuis la source.
:::

:::exemple[Cycle absorbant (exemple du cours)]
Le circuit $X \to Y \to Z \to X$ pèse $1 + (-3) + 1 = -1$. Chaque tour supplémentaire fait baisser le poids de $1$ : après $k$ tours, il vaut $-k$. La distance vaut $-\infty$.

Dans un graphe **non orienté**, une seule arête de poids négatif suffit à créer un tel cycle (un aller-retour sur cette arête) : Bellman-Ford s’emploie sur des graphes **orientés**.
:::

## Déroulé sur l’exemple du cours (source $S$)

```graph title="Graphe orienté du cours, avec un arc négatif B → C"
{
  "directed": true, "width": 580, "height": 240,
  "nodes": [
    { "id": "S", "x": 70, "y": 120, "tone": "source", "badge": "0" },
    { "id": "A", "x": 205, "y": 55, "tone": "done", "badge": "2" },
    { "id": "B", "x": 205, "y": 190, "tone": "done", "badge": "5", "badgePos": "bottom" },
    { "id": "C", "x": 365, "y": 120, "tone": "done", "badge": "1" },
    { "id": "T", "x": 510, "y": 120, "tone": "target", "badge": "7" }
  ],
  "edges": [
    { "from": "S", "to": "A", "weight": 2, "state": "path" },
    { "from": "S", "to": "B", "weight": 7 },
    { "from": "S", "to": "C", "weight": 5 },
    { "from": "A", "to": "B", "weight": 3, "state": "path" },
    { "from": "B", "to": "C", "weight": -4, "state": "path" },
    { "from": "C", "to": "T", "weight": 6, "state": "path" }
  ],
  "note": "Distances finales en étiquette. Plus court chemin : S, A, B, C, T, de poids 2 + 3 − 4 + 6 = 7."
}
```

Le graphe a $n = 5$ sommets et 6 arcs. À chaque passe, les arcs sont relâchés dans cet ordre, choisi exprès défavorable : ① $C \to T$, ② $B \to C$, ③ $A \to B$, ④ $S \to A$, ⑤ $S \to B$, ⑥ $S \to C$. Une mise à jour faite pendant une passe sert tout de suite aux arcs suivants de la même passe.

| Après | $S$ | $A$ | $B$ | $C$ | $T$ | Ce qui a changé |
|---|---:|---:|---:|---:|---:|---|
| départ | $0$ | $\infty$ | $\infty$ | $\infty$ | $\infty$ | |
| passe 1 | $0$ | $2$ | $7$ | $5$ | $\infty$ | ④ ⑤ ⑥ depuis $S$ |
| passe 2 | $0$ | $2$ | $5$ | $3$ | $11$ | ① $5 + 6$, ② $7 - 4$, ③ $2 + 3$ |
| passe 3 | $0$ | $2$ | $5$ | $1$ | $9$ | ① $3 + 6$, ② $5 - 4$ |
| passe 4 | $0$ | $2$ | $5$ | $1$ | $7$ | ① $1 + 6$ |
| vérification | $0$ | $2$ | $5$ | $1$ | $7$ | rien : pas de cycle négatif |

: Distances après chaque passe de Bellman-Ford

Les prédécesseurs finaux sont $\text{pred}[A] = S$, $\text{pred}[B] = A$, $\text{pred}[C] = B$ et $\text{pred}[T] = C$ : le chemin $S \to A \to B \to C \to T$, de poids $7$. Il compte 4 arcs : il fallait bien les $n - 1 = 4$ passes pour que l’information remonte jusqu’à $T$ avec cet ordre défavorable.

## Dijkstra ou Bellman-Ford ?

| Critère | Dijkstra | Bellman-Ford |
|---|---|---|
| Poids négatifs | non (résultat faux possible) | oui, sans cycle négatif |
| Cycle de poids négatif | non détecté | détecté à la passe de vérification |
| Principe | glouton : fige le sommet le plus proche | relâche tous les arcs $n - 1$ fois |
| Complexité | $O((n + m)\log n)$ ou $O(n^2)$ | $O(n \times m)$ |
| À utiliser | dès que tous les poids sont $\ge 0$ | dès qu’un poids peut être négatif |

: Comparaison des deux algorithmes

:::exam[Arrêt anticipé]
Si, pendant une passe $k < n - 1$, **aucune** distance ne change, les passes suivantes ne changeront rien non plus : on peut s’arrêter et conclure qu’il n’y a pas de cycle négatif.
:::

:::piege
Ne confondez pas **arc négatif** et **cycle négatif**. L’exemple ci-dessus contient un arc de poids $-4$ et se résout parfaitement. Seul un circuit de poids total négatif empêche de définir une distance.
:::

::::exercice[Repérer un cycle absorbant]
Un graphe orienté contient le circuit $P \to Q \to R \to P$ de poids $4$, $-6$ et $1$. Bellman-Ford va-t-il le signaler ?

:::solution
Le circuit pèse $4 - 6 + 1 = -1 < 0$ : c’est un cycle de poids négatif. S’il est accessible depuis la source, une distance baissera encore pendant la passe de vérification, et Bellman-Ford signalera qu’aucun plus court chemin n’existe vers les sommets concernés.
:::
::::

:::autoeval
1. Un graphe a 8 sommets. Combien de passes de relâchement fait Bellman-Ford avant la vérification ?
   - [ ] 8
   - [x] 7
   - [ ] Autant que d’arcs

   > Un chemin simple a au plus $n - 1 = 7$ arcs : 7 passes suffisent.
2. Pendant la passe de vérification, $\text{dist}[T]$ baisse encore. Que conclure ?
   - [ ] Il fallait une passe de plus
   - [x] Il existe un cycle de poids négatif accessible depuis la source
   - [ ] Le graphe a un arc négatif, rien de plus

   > Après $n - 1$ passes, toute baisse révèle un cycle absorbant.
3. Tous les poids sont positifs et le graphe est grand et creux. Quel algorithme choisir ?
   - [x] Dijkstra avec une file de priorité
   - [ ] Bellman-Ford
   - [ ] Les deux donnent la même complexité

   > $O((n + m)\log n)$ contre $O(n \times m)$ : Dijkstra est bien plus rapide quand il s’applique.
:::

```source title="Cours 1 · Bellman-Ford"
assets/ro/cours/g1-p47-cycle-neg.webp | Diapo 47 : le cycle de poids négatif
assets/ro/cours/g1-p49-bf-algo.webp | Diapo 49 : l’algorithme de Bellman-Ford
assets/ro/cours/g1-p55-bf-res.webp | Diapo 55 : passe de vérification et chemin final
assets/ro/cours/g1-p58-comparatif.webp | Diapo 58 : Dijkstra ou Bellman-Ford
```
