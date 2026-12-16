# Vertical slice — spécification exécutable
Objectif : une session de 15 à 30 minutes avec réserve, atelier, salle rituelle et habitat. Trois archétypes étalons : diablotin bipède INF-3, cerbère quadrupède INF-4, fantôme flottant SPE-1. Aucun pack requis.
## Séquence
1. Prendre un ingrédient, le peser et le déposer sur une station.
2. Tracer un graphe fictif de trois nœuds (origine, forme, stabilisation).
3. Calculer un résultat déterministe et afficher les signes de manifestation.
4. Créer un individu avec UUID, seed, rig et besoins.
5. Transférer vers un habitat compatible.
6. Simuler faim ou énergie, interaction et incident récupérable.
7. Sauvegarder, quitter, recharger, retrouver le même individu.
## Interfaces
RitualRequest: glyphGraph, ingredientLots, seed, rulesVersion. RitualResult: familyId, genome, stability, incident, consumedLots. EntityState: uuid, genome, habitatId, needs, memory, status. Les opérations de consommation et création sont atomiques.
## Critères
Même requête canonique = même génome ; aucune duplication après annulation ; trois silhouettes distinctes ; sauvegarde restaurée ; habitat incompatible refusé avec diagnostic ; aucun asset de pack requis. Les meshes gris sont acceptables pour M1, pas pour validation artistique M2.
## Découpage
A: simulation pure testable hors moteur. B: intégration UE5 et interactions. C: rig et animation. D: habitat et IA. E: sauvegarde et QA. Ne pas engager la production massive avant validation de la boucle.
