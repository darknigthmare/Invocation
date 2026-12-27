# Audio et effets visuels
Chaque manifestation possède quatre phases : anticipation, apparition, stabilisation, résidu. Définir événements synchronisés avec animation, éclairage, audio, particules, caméra et physique. Les effets ne déterminent pas seuls la réussite du rituel.
Signatures : cosmique distorsion et nappes graves ; infernal braises et chaleur ; spectral transparence et murmures ; nécrobiologie pulsations organiques ; cyber glitch et synthèse ; kawaii adulte scintillements stylisés ; Chibi rebonds et sons de mascotte ; Joke contraste comique.
Voix procédurales : bibliothèque originale de couches souffle, tonalité, texture, intensité, distance. Pas de clonage non autorisé. Sous-titres pour indices sonores importants.
Budgets par pièce et distance : limiter particules, lumières dynamiques, sources audio et decals. Pooling, LOD, culling, durée de vie. Réglages flash, mouvement, gore, volume, jumpscares. Alternatives neutres pour chaque effet filtrable.
Tests : synchronisation, saturation audio, 10 manifestations successives, interruption, sauvegarde, accessibilité, filtrage et profilage.

## Les quatre temps du cercle · 0.15.0

Dans le sanctuaire, le serveur ou le moteur autonome confirme d’abord l’invocation, l’hybridation, l’éclosion de la nurserie ou le retour d’un écho. Le [client](../../web/src/scene.js) montre ensuite le résultat. Cette séquence ne réserve aucun ingrédient, ne change pas la graine et ne peut pas faire échouer le rituel.

| Temps depuis la confirmation | Repère du HUD | Ce que le joueur voit |
| --- | --- | --- |
| 0 à 0,55 s | Anticipation | La première pierre s’allume et les traits du cercle se forment. |
| 0,55 à 1,45 s | Apparition | La silhouette grandit entre les rubans. L’éclat culmine vers 0,82 s. |
| 1,45 à 2,40 s | Stabilisation | Le modèle est à taille normale. La troisième pierre s’allume et l’éclairage décroît. |
| 2,40 à 3,60 s | Résidu | Les dernières particules se dispersent et la lumière de la salle reprend le dessus. |

**Interruption.** Le joueur peut transférer l’individu immédiatement. Changer de pièce, ouvrir un panneau ou perdre le focus coupe les effets. Une image tardive saute directement au temps courant sans empiler les sons manqués. L’[horloge](../../web/src/ritual-clock.js) ne s’enregistre pas dans les sauvegardes. Les naissances du Creuset, des Marées et de la Volière conservent leurs propres séquences.

### Signatures et budgets

| Signature | Affectation au cercle | Motifs visuels et sonores |
| --- | --- | --- |
| Infernale | INF, DLC05 | Chaleur, braises et grondement |
| Spectrale | SPE et échos restaurés | Voiles translucides et souffle filtré |
| Cosmique | COS, DLC06 | Spirales et onde grave |
| Organique | NEC et formes vivantes sans signature dédiée | Pulsations et fibres |
| Mécanique | CYB, BIO, ART, DLC09 et autres objets articulés | Segments, impulsions et verrous |
| Kawaii adulte | KAW, DLC07 | Cristaux et tintements |
| Chibi | CHI, DLC08 | Rebond et pépiement |
| Joke | JOK, DLC10 | Confettis, chute et ressort |

Les huit signatures partagent les mêmes [trois passes](../../web/src/manifestation.js) et la même texture de glyphes. La couleur de base reste liée à la morphologie. Le bruit audio est partagé entre les voix et l’ambiance. [Le mélangeur](../../web/src/sound.js) limite les effets courants à 24 sources, réserve séparément le pouls du sas et limite le signal en sortie. [La synthèse](../../web/src/foley.js) couvre 32 temps et 15 gestes ou alertes. Le souffle spectral ne contient aucune voix enregistrée.

**Options.** L’atténuation limite le facteur de la lampe à 15 % du maximum et le gain des trois passes à 26 %. Ces valeurs décrivent les réglages du rendu. Elles ne sont pas une mesure de luminance de l’écran ni une garantie médicale. Sans mouvement, le modèle apparaît directement à sa taille finale, sans ces trois passes ni lampe de manifestation. [Les légendes](../../web/src/feedback.js) restent disponibles quand le son est coupé.

Les voix procédurales dialoguées, l’occlusion acoustique à travers les murs, les effets de caméra et les réactions physiques aux particules restent à travailler. Le [nœud Unreal proposé](../../unreal/README.md) couvre uniquement l’horloge.
