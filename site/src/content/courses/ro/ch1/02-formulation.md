---
id: ch1-formulation
title: Formuler un Programme Linéaire, pas à pas
chapter: ch1
order: 2
updated: 2027-01-01
objectives:
  - Appliquer la méthode en 4 étapes pour passer d’un énoncé à un PL
  - Calculer un profit unitaire net à partir des prix et des coûts
  - Transformer une minimisation en maximisation
  - Reconnaître les grandes familles de problèmes (production, transport, mélange, planification, personnel)
sources:
  - RO_01.pdf (diapos 4, 7, 8, 11 à 15)
  - TD1.pdf
---

:::essentiel
Pour traduire un énoncé en Programme Linéaire sans erreur, suivez toujours les mêmes **quatre étapes** :

1. **Variables de décision** : que doit-on décider ? Écrivez chaque variable avec son **unité** (« nombre d’unités de $P_1$ produites **par jour** »).
2. **Fonction objectif** : que veut-on maximiser ou minimiser ? Si l’énoncé parle de **profit**, c’est le prix de vente **moins** les coûts.
3. **Contraintes** : une inégalité ou une égalité par ressource, demande ou règle, avec des **unités cohérentes** des deux côtés.
4. **Contraintes de signe** : $x_j \ge 0$ pour chaque variable (ne jamais les oublier).
:::

:::exemple[Exemple 1 du cours · production sur trois machines]
Une compagnie fabrique deux produits $A$ et $B$ sur trois machines. Le profit est de $3$ Dh pour $A$ et $5$ Dh pour $B$.

| Machine | Heures par unité de $A$ | Heures par unité de $B$ | Heures disponibles |
|---|---:|---:|---:|
| Machine 1 | $1$ | $0$ | $4$ |
| Machine 2 | $0$ | $2$ | $12$ |
| Machine 3 | $3$ | $2$ | $18$ |

**1. Variables.** $x_1$ = quantité de $A$ à fabriquer, $x_2$ = quantité de $B$.

**2. Objectif.** Le profit total est $3x_1 + 5x_2$, à maximiser.

**3. Contraintes.** Sur chaque machine, le temps utilisé ne dépasse pas le temps disponible : une ligne du tableau donne une contrainte.

**4. Signe.** On ne produit pas de quantité négative.

$$
\begin{aligned}
&\max\; Z = 3x_1 + 5x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & x_1 \le 4 && \text{(machine 1)} \\
  & 2x_2 \le 12 && \text{(machine 2)} \\
  & 3x_1 + 2x_2 \le 18 && \text{(machine 3)} \\
  & x_1,\ x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$
:::

:::exemple[Exemple du cours · l’usine $P_1$ / $P_2$ et le profit net]
L’énoncé donne séparément le **prix de vente** et les **coûts** par unité :

| | $P_1$ | $P_2$ | Disponibilité |
|---|---:|---:|---:|
| Coût de la matière première | $2$ | $2$ | |
| Coût de la main-d’œuvre | $5$ | $4$ | |
| Temps machine (h) | $2$ | $1$ | $9$ h / jour |
| Temps d’emballage (h) | $1$ | $2$ | $9$ h / jour |
| Prix de vente | $10$ | $8$ | |

On calcule d’abord le **profit unitaire net** : $10 - (2 + 5) = 3$ pour $P_1$ et $8 - (2 + 4) = 2$ pour $P_2$. Autrement dit
$$
Z = (10x_1 + 8x_2) - (2x_1 + 2x_2) - (5x_1 + 4x_2) = 3x_1 + 2x_2
$$

$$
\begin{aligned}
&\max\; Z = 3x_1 + 2x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & 2x_1 + x_2 \le 9 && \text{(machines)} \\
  & x_1 + 2x_2 \le 9 && \text{(emballage)} \\
  & x_1,\ x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$

Toute valeur de $(x_1, x_2)$ qui satisfait les quatre contraintes est une **solution réalisable**. Ce modèle servira de fil rouge pour la résolution graphique et le Simplexe.
:::

## Maximiser ou minimiser : c’est la même chose

Un PL peut avoir des égalités, des inégalités dans l’autre sens, ou chercher un minimum. Minimiser $z$ revient à maximiser $-z$ : les **mêmes** solutions sont optimales.

$$
\min\ z = 3x_1 - 8x_2 \quad\Longleftrightarrow\quad \max\ y = -z = -3x_1 + 8x_2
$$

(avec les mêmes contraintes, ici $x_1 + 4x_2 \le 10$ et $x_1, x_2 \ge 0$).

## Les grandes familles de problèmes

| Famille | Exemple (TD 1) | Variables typiques | Contraintes typiques |
|---|---|---|---|
| Production | Produits $A$ et $B$ (ex. 2) | $x_j$ = quantité du produit $j$ | Capacités ($\le$), marché ($\le$) |
| Transport | Dépôts $D_1, D_2$ vers magasins $A, B, C$ (ex. 1) | $x_{ij}$ = quantité envoyée de $i$ vers $j$ | Offre de chaque dépôt ($\le$), demande de chaque magasin ($=$) |
| Mélange | Calcaire, maïs, soja (ex. 3) | $x_j$ = kg de l’ingrédient $j$ dans 1 kg | Somme $= 1$, seuils minimum et maximum |
| Planification | Production sur 3 mois (ex. 4) | $x_t, y_t, I_t$ par mois $t$ | Bilan de stock : $I_{t-1} + x_t + y_t - D_t = I_t$ |
| Personnel | 5 jours de travail, 2 de repos (ex. 5) | $x_j$ = employés qui commencent le jour $j$ | Chaque jour est couvert |

:::piege
Deux erreurs coûtent des points à chaque examen :

- **Profit ou prix ?** Si l’énoncé donne des coûts, le coefficient de l’objectif est le **profit net** (prix moins coûts), pas le prix de vente.
- **Unités mélangées.** Une disponibilité **par an** face à une production **par mois** : divisez par 12 avant d’écrire la contrainte.
:::

::::exercice[Reformuler en maximisation]
Écrivez le problème suivant sous forme de maximisation :
$$
\begin{aligned}
&\min\ z = 2x_1 + 5x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & x_1 + x_2 \ge 4 \\
  & x_1, x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$

:::solution
On maximise l’opposé de l’objectif, les contraintes ne changent pas :
$$
\begin{aligned}
&\max\ y = -z = -2x_1 - 5x_2 \\
&\text{s.c.}\quad \left\{\begin{aligned}
  & x_1 + x_2 \ge 4 \\
  & x_1, x_2 \ge 0
\end{aligned}\right.
\end{aligned}
$$
La valeur optimale de $z$ est l’opposé de celle de $y$.
:::
::::

:::autoeval
1. Un produit se vend $10$ ; sa matière première coûte $2$ et sa main-d’œuvre $5$. Quel coefficient mettre dans la fonction objectif « profit » ?
   - [ ] $10$
   - [ ] $7$
   - [x] $3$

   > Profit net = prix de vente − coûts = $10 - (2 + 5) = 3$.
2. L’entreprise dispose de $96\,000$ kg de matière **par an** et planifie sa production **par mois**. Quel second membre écrire ?
   - [ ] $96\,000$
   - [x] $8\,000$
   - [ ] $1\,152\,000$

   > On ramène la disponibilité à la même période que les variables : $96\,000 / 12 = 8\,000$ kg par mois.
3. « Les tables ne dépassent pas le double des chaises » ($x_T$ tables, $x_C$ chaises) s’écrit :
   - [x] $x_T \le 2x_C$
   - [ ] $2x_T \le x_C$
   - [ ] $x_T + x_C \le 2$

   > Le nombre de tables est borné par deux fois le nombre de chaises : $x_T \le 2x_C$, soit $x_T - 2x_C \le 0$.
:::

```source title="Cours RO_01 · l’exemple de l’usine"
assets/ro/cours/ro01-p12-ex-usine.webp | Diapo 12 : les données de l’usine (P1, P2)
assets/ro/cours/ro01-p14-formulation.webp | Diapo 14 : le programme linéaire obtenu
```
