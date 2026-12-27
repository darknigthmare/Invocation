# Économie et progression
Ressources : monnaie, ingrédients, connaissances, capacité d'habitat, énergie et temps. Sources : commandes, contrats d'étude, échanges volontaires, culture, sous-produits, récupération. Dépenses : équipements, consommables, entretien, agrandissement, recherche. Pas de gacha ni microtransactions nécessaires.
Contrats : objectif vérifiable, délai facultatif, récompense annoncée, conditions et annulation. Aucun contrat ne doit exiger un pack désactivé. Les fournisseurs proposent un stock commun garanti et un assortiment variable reproductible.
Progression par découvertes et maîtrise : initiation, alchimie, confinement, spécialisation, hybridation, automatisation, primordiaux. Déblocages sous forme de graphe de prérequis, avec plusieurs chemins. Aucun verrou basé uniquement sur le temps réel.
Équilibrage : suivre coût moyen d'une invocation, temps de préparation, coût d'entretien, rendement de ressources, fréquence des incidents. Prévoir un filet de sécurité sans duplication exploitable. Sandbox permet de neutraliser les contraintes.
Tests : faillite, rupture de stock, annulation de commande, livraison pleine, contrat impossible, sauvegarde, changement de pack.

## Le livre des dix rangs · J14

Le grimoire (**K → Études**) conserve les dix objectifs de base. Dix découvertes complètent le parcours. La première récolte de serre, la première livraison, une éclosion, une fermeture de faille, un lien, une relique, le sauvetage d’une cellule, un soin automatisé, une traversée et un écho peuvent être réalisés dans n’importe quel ordre. Une transmutation au mortier vaut aussi pour l’atelier. L’appui sur le pilon seul ne valide aucune étude.

| Études | Rang | Études | Rang |
|---:|---|---:|---|
| 0 | Novice | 9 | Conjurateur |
| 2 | Initié | 10 | Maître des entités |
| 4 | Alchimiste | 13 | Architecte dimensionnel |
| 6 | Invocateur | 16 | Souverain du Néant |
| 8 | Occultiste | 20 | Transcendant |

Les [conditions du grimoire](../../web/src/scholarship.js) préservent les dix études existantes et déduisent les nouvelles des données encore présentes dans la partie. Les dates antérieures au registre restent inconnues. Le carnet indique les revenus, les dépenses, le solde le plus bas et les transitions d’un stock positif à zéro, séparément pour le sac et les fournisseurs. Un geste confirmé compte comme une action. Les consultations et les rechargements ne comptent pas.

### Campagnes de référence

Lancer `node tools/campagnes.mjs` à la racine. Le [scénario](../../tools/campagnes.py) appelle les mêmes opérations que le jeu puis soumet les réponses au véritable calcul des rangs. Les quatre parties démarrent avec 500 crédits et sans pack supplémentaire. Chacune comporte trois restaurations avec le validateur de l’édition autonome. L’heure de la demeure vaut un cycle simulé. La durée réelle d’une partie humaine reste à mesurer.

| Parcours | Cycles | Actions | Dépenses | Recettes | Minimum | Solde final | Sac à zéro | Marché à zéro |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Artisan, mortier et trois éclats | 20 | 48 | 172 | 60 | 328 | 388 | 0 | 0 |
| Rupture chez le fournisseur | 24 | 49 | 279 | 146 | 252 | 367 | 0 | 2 |
| Dépense des 500 crédits | 25 | 60 | 656 | 345 | 0 | 189 | 0 | 4 |
| Réserve privée de gel | 20 | 50 | 172 | 180 | 393 | 508 | 3 | 0 |

**Arbitrage.** Les prix restent inchangés à l’issue de ces essais. Une revente libère une unité pour la commande refusée. À zéro crédit, un lys gratuit, sa prime et la revente de marchandises permettent de construire une nouvelle cellule. Sans gel, les trois lots d’ichor et de chitine suffisent pour la mutation puis l’hybridation. Le compte du sac inclut le passage à zéro des deux réactifs. La prime d’intervention autonome attend que le purificateur fonctionne réellement. Les quatre durées illustrent des routes optimisées sans établir les durées de carrière visées par la bible.
