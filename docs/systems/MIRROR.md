# Le Sas des doubles

**Jouable en 0.11.0 dans les éditions web Three.js et WebGL 2.** Le Ravisseur de voix a pris l’apparence d’un résident. Pour ouvrir les portes, retrouver le véritable individu parmi les deux silhouettes. Le sas permet de vérifier un résident dans sa propre cellule ou de l’accompagner vers une autre. Le transfert ordinaire reste disponible.

## Traverser avec le fantôme

Dans **La première garde**, appuyer sur **X** ou ouvrir **La demeure → Sas**. La fiche du résident dans **Habitats** donne aussi accès au sas. Pour commencer dans une demeure vide, une obsidienne spectrale permet d’invoquer un fantôme ou un diablotin depuis l’accueil du sas.

1. Choisir le **Fantôme** et sa chambre spectrale, puis **Inspecter**. En haut de la scène, l’empreinte de référence indique un soleil et quatre battements.
2. Balayer les deux silhouettes d’un seul geste à la souris ou au doigt. Le bouton **Prisme** et la touche **Q** donnent la même mesure. À gauche apparaît un œil. À droite apparaît un soleil.
3. Choisir **Pouls** ou appuyer sur **E**. La série de gauche précède celle de droite. Compter chaque double coup comme un battement. On en entend deux à gauche, quatre à droite. Les nombres restent lisibles à l’écran, même sans son. On peut réécouter ou prendre les deux mesures dans l’ordre inverse.
4. Choisir **Droite** avec le bouton ou la flèche **→**. Les deux indices correspondent à l’empreinte. Le Ravisseur se dévoile à gauche. Pour voir son masque, choisir **Examiner le Ravisseur**, glisser pour tourner et prendre un cliché avec **F8**. **Reculer** ou **Échap** rend la main au transfert.
5. Appuyer quatre fois sur **E**, une fois par étape. Les commandes successives sont **Ouvrir les portes**, **Approcher du seuil**, **Franchir le seuil** et **Refermer le sas**. Seule la fermeture valide le passage.
6. Réclamer les **75 crédits** à l’accueil du sas ou dans les contrats avec **C**. Sans autre dépense ni gain, le solde de la première garde passe de 430 à 505 crédits. La faille de la chambre spectrale reste à traiter dans la [Galerie des Veilleurs](GALLERY.md).

En cas d’erreur, le résident reste en sécurité. Le **Registre de la demeure** consigne la tentative et le compteur d’erreurs augmente. Reprendre le prisme et le pouls avant de choisir de nouveau. La graine du génome fixe le côté de l’original, son symbole et ses deux à quatre battements. L’imitation diffère sur les deux mesures. Recharger la partie ou réécouter donne les mêmes indices.

## Lire les trois billets de la veilleuse

Choisir le livre à l’accueil ou **Grimoire → Journal → Registre du sas**. Chaque rapport garde la destination, le cycle, le côté de l’original et le nombre d’erreurs du **premier passage terminé** de cet individu. Les billets se déchiffrent à partir de ces rapports, même quand les anciennes alertes quittent le Registre de la demeure.

| Billet | Condition | Exemple dans La première garde |
| --- | --- | --- |
| Le nom sous le verre | Terminer une traversée | Inspecter le fantôme et refermer le sas |
| La voix empruntée | Terminer le premier passage d’un résident sans erreur | Choisir le fantôme à droite dès le premier essai |
| Le troisième battant | Consigner trois morphologies différentes | Inspecter le fantôme (spectre), le cerbère (quadrupède) et le diablotin (bipède) |

La première inspection peut révéler deux billets à la fois. Si le rapport du fantôme contient une erreur, tenter un premier passage sans faute avec un autre résident. Dans la première garde, le cerbère porte une lune à quatre battements et le diablotin une étoile à deux battements. Refaire une traversée sert d’exercice. Le premier rapport reste intact et la prime du contrat ne se réclame qu’une fois par partie.

## Réserver, interrompre et reprendre

Pour changer de cellule, choisir une destination libre, compatible et alimentée puis **Réserver le sas**. Au besoin, choisir **Bâtir une cellule** au prix affiché. Une seule réservation peut être active. Elle bloque les transferts ordinaires du sujet et ceux qui visent sa destination. Les autres résidents peuvent continuer à déménager.

- **Quitter la salle** conserve le dossier. L’horloge automatique marque une pause dans le sas. Une attente volontaire avec **T** fait avancer toute la demeure. En expédition, rentrer avant de reprendre.
- **Rétablir le courant** ou réactiver le pack du résident permet de poursuivre à la même étape. Si une panne prolongée a provoqué une évasion, terminer la traversée reconfine le sujet.
- **Annuler avec la croix** libère la destination, même en panne ou avec le pack désactivé. Jusqu’à la fermeture des portes, le déplacement visible sur la plateforme ne change pas l’affectation du résident. Une inspection sur place conserve son activité.
- **F2** ouvre les sauvegardes. La partie conserve le résident choisi, la destination, les mesures déjà prises, les erreurs, l’étape et les rapports. Les anciennes parties commencent avec un sas libre et un registre vide. Un fichier exporté depuis une édition autonome peut rejoindre une autre installation autonome. Les fichiers du serveur local exigent le serveur et sa clé d’origine.

## Conception et suite P1

La [simulation Python](../../prototype/world.py) gère la réservation et valide le transfert. Elle [recalcule les indices](../../prototype/mirror.py) depuis le génome sans créer de seconde créature. Le [client web](../../web/src/mirror-rules.js) interprète le balayage, anime le passage et déduit les billets du registre. Le [calcul C++17](../../unreal/MIRROR.md) préfigure ces contrôles dans Unreal. L’intégration en éditeur reste à vérifier.

**Prochaine étape proposée pour les incidents surnaturels.** Relier les apparitions à l’historique des failles et aux témoins de chaque aile. Après une faille, un témoin pourrait signaler une voix entendue dans une cellule vide. Le joueur retrouverait cette cellule dans le registre et déciderait d’ouvrir une enquête. Prévoir une transcription pour chaque témoignage et vérifier qu’une enquête interrompue laisse toujours une issue au résident.
