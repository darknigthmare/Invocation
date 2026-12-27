# ABYSSARIUM — Invocation

Dans cette simulation solo à la première personne, vous dirigez une demeure dédiée aux arts occultes. Tracez des glyphes, invoquez des créatures et aménagez leurs habitats. Ce projet de Demonic Invocation Games s’adresse à un public adulte. Abyssarium est son nom de travail.

## Jouer dans le navigateur

La [version 0.18.0](web/README.md) propose deux modes de lancement. L’édition autonome embarque la simulation Python avec Pyodide et WebAssembly. Le navigateur exécute le jeu et conserve la partie sur cet appareil. L’édition locale utilise toujours le serveur Python et les anciennes sauvegardes.

**Pour publier sur Vercel**, importer ce dépôt depuis la racine avec la branche `main`. Le fichier [vercel.json](vercel.json) configure la compilation et le répertoire public. Suivre le [guide Vercel](web/README.md#déploiement-sur-vercel) pour les vérifications. Aucune clé de jeu à configurer.

**Pour retrouver une partie locale 0.1.0, 0.2.0, 0.3.0, 0.4.0, 0.5.0, 0.6.0, 0.7.0, 0.8.0, 0.9.0, 0.10.0, 0.11.0, 0.12.0, 0.13.0, 0.14.0, 0.15.0, 0.16.0 ou 0.17.0**, [conserver la clé locale et les données du navigateur](web/README.md#sauvegardes). Les parties de deux adresses différentes sont indépendantes.

**Les eaux du Trèfle.** Ouvrez les Marées de verre avec **F**. Versez l’ichor, tracez trois boucles dans le même sens autour du centre ou choisissez le modèle **3**. Une raie à quatre yeux révèle le cinquième feuillet. Avec **U → Aménager → Verrière**, ajoutez un accès aux Marées. Dans la Volière (**Maj + N**), observez la lune à la surface du bassin. Les options graphiques permettent de régler séparément les reflets plans, l’occlusion ambiante et le halo lumineux.

**La relève des Veilleurs.** Ouvrez **La première garde → Personnaliser une relève**. Choisissez deux ou trois failles, une panne éventuelle et le stock de cristaux. Dans l’aile de verre (**U**), lancez la ronde de Myr, activez Éclat et avancez d’une heure. Si trois failles menacent, laissez passer une deuxième heure. Revenez en galerie, rétablissez le courant si nécessaire, terminez chaque sceau et réclamez la prime de 40 crédits. Consultez les [vingt objectifs de jeu et six priorités techniques](docs/CHANTIERS.md) et le [protocole Unreal](unreal/CONTROLE.md).

**La résonance des salles.** Au casque, tournez le dos au cercle puis revenez vers lui. Essayez la [première garde](web/README.md) et comparez la réception des pas dans la crypte et la serre. Le diablotin, le cerbère et le fantôme ont chacun un effet d’apparition. Le sceau se brise et le souffle dévie les flammes proches. Les [commandes et le contraste](docs/systems/UI_UX.md) se règlent depuis l’accueil. Les [temps d’image](docs/TECHNICAL_DESIGN.md) peuvent s’exporter dans la partie.

**Unreal Engine 5.6.** Le [guide de la manifestation](unreal/MANIFESTATION.md) décrit le composant d’autel, le branchement Niagara et UMG, la banque de 32 sons et les tests à exécuter dans l’éditeur. Les sources nécessitent encore une compilation dans le moteur.

**Les quatre temps du cercle.** Activez les sous-titres des effets dans **Paramètres**, puis invoquez un diablotin. Les quatre losanges suivent le son et les signes au sol. Avec **E**, transférez le résident dès que vous le souhaitez. Avec **B**, réglez les trois automates de sa cellule. [Guide du cercle](docs/systems/AUDIO_VFX.md) · [Avancement et priorités](docs/AVANCEMENT.md).

**La lumière des verrières.** Dans **Paramètres**, choisir **Haute** et activer **Éclairage cinématique**. Dans le sanctuaire, la lumière traverse la rosace et ses rayons s’interrompent au passage des silhouettes. Dans la serre, les arches projettent leurs ombres sur les dalles. Observer les membranes à contre-jour dans la volière et les gouttes projetées par la roue des Marées. [Guide des effets et des réglages](docs/systems/LIGHTING.md).

**La Volière des songes.** Depuis **La demeure → Songes** ou avec **Maj + N**, tissez trois chrysalides. Chaque heure de lumière peut faire progresser plusieurs nids. Aidez-vous du prisme, observez les papillons après leur éclosion et retrouvez-les ensemble dans **Ballet**. [Parcours en quatre heures de jeu](docs/systems/DREAM.md).

**Les Marées de verre.** Ouvrez **La demeure → Marées** ou appuyez sur **F** hors du salon. Dosez 30 ml d’ichor, brassez quatre tours et dessinez un anneau pour invoquer une raie Lagune. Essayez ensuite un huit et comparez la taille et les yeux. Le [chapitre des Marées](docs/systems/TIDE.md) explique les trois robes, la première contamination, le partage des fioles avec le Creuset et les quatre feuillets de l’atlas.

**Le Sas des doubles.** Depuis **La demeure → Sas** ou avec **X**, comparez deux silhouettes au prisme et au pouls. Démasquez le Ravisseur de voix, examinez son masque et guidez le résident jusqu’à sa cellule. Le [chapitre du sas](docs/systems/MIRROR.md) explique la traversée, les trois billets de la veilleuse et la prime de 75 crédits.

**Le Dragon des failles.** Depuis **La demeure → Creuset** ou avec **Y**, versez 60 ml d’ichor et reliez les cinq étoiles. Une précision d’au moins 90 % donne quatre ailes. Pour une queue de plumes, partez de la droite. Le [chapitre du Creuset](docs/systems/CRUCIBLE.md) explique la consommation des fioles, le génome v6 et la volière.

**Le Salon des murmures.** Dans **La première garde**, appuyez sur **O**. Écoutez le fantôme et présentez-lui un talisman. Trois accords permettent de rappeler ce résident au cercle s’il s’échappe. Avec **D**, jouez à deux sur le même écran. Avec **F**, guidez le regard du résident et prenez son portrait avec **F8**. Le [chapitre du salon](docs/systems/WHISPERS.md) explique les besoins et le rappel.

**L’Aile de verre.** Dans le menu, choisissez **La demeure → Aile de verre** ou appuyez sur **U** pendant une partie. Prenez une graine à la réserve et plantez-la au vivarium. Glissez le vivarium sur les cristaux violets en C3 pour obtenir trois obsidiennes au lieu de deux. Vous pouvez aussi confier une ronde à Myr. Elle isolera les failles de la galerie pendant votre absence. Le [chapitre de l’aile](docs/systems/WING.md) détaille les seize plans et les limites de la sentinelle.

**La Galerie des Veilleurs.** Dans le menu, choisissez **La première garde** pour commencer avec un diablotin, un fantôme et un cerbère. Appuyez sur **E** et isolez la faille de la chambre II avant 21 h. Terminez les trois signes, nourrissez un résident et encaissez la prime avec **C**. Ce départ remplace la sauvegarde automatique. Pour conserver votre progression, choisissez **Continuer** et ouvrez la galerie avec **0**. Le [chapitre de la galerie](docs/systems/GALLERY.md) détaille les incidents simultanés et les conditions de reprise.

**Le Comptoir des Brumes.** Avec **9** puis **E**, commandez deux obsidiennes. Attendez quatre heures, ouvrez le coffre et rangez le lot. Avec **V**, pesez trois unités et confirmez la dose du rituel à l’équilibre. Le [chapitre du comptoir](docs/systems/DELIVERY.md) donne les prix et les règles de la balance.

**Avant un changement d’adresse web**, ouvrez les sauvegardes avec **F2** et exportez un fichier par partie. Dans une autre édition autonome, choisissez **Importer une partie** ou **Charger une partie**, puis ouvrez le fichier. L’édition avec serveur Python nécessite la même clé locale. Voir le [guide du transfert](web/README.md#transférer-une-partie).

**Pour jouer hors ligne avec une partie exportée du site**, choisissez [l’édition autonome avec lanceur](web/README.md#édition-autonome-hors-ligne). Elle utilise les mêmes fichiers et le même format de transfert que le site.

**La Crypte des Échos.** Invoquez un spécimen et confiez-le à un habitat. Appuyez sur **8** puis **E** pour saisir son empreinte. Alignez les anneaux du cadran et restaurez son écho. Dans **Grimoire → Lignées** ou avec **L**, retrouvez les individus qui lui sont liés et comparez-les en 3D. Le [chapitre de la crypte](docs/systems/CRYPT.md) détaille les règles et les cas de reprise.

Le tracé du rituel accepte les gestes en plusieurs temps. Reprenez au point bleu après une interruption ou utilisez **Tab** et **Entrée**. Le jeu conserve le dernier trait validé pendant que vous dessinez son remplaçant.

**La Nurserie astrale.** Depuis la demeure, appuyer sur **N** ou choisir **Atelier → Nurserie**. Incuber un diablotin, un cerbère ou un fantôme. Guetter les premières fissures, puis faire éclore le spécimen et le transférer en habitat. Un œuf mature peut attendre le retour d’une expédition.

Depuis le menu, choisissez **La demeure → Serre**. Le jeu commence à 18 h. Un lys de lune planté à cette heure donne deux obsidiennes spectrales en quatre cycles. La lumière évolue dans la serre et le sanctuaire. Pendant vos expéditions, des automates peuvent nourrir les résidents, nettoyer les cellules et rétablir le courant. Le registre conserve les 64 derniers événements de la demeure.

Le [bilan de la bible du jeu](docs/ETAT_DU_JEU.md) recense les systèmes jouables, ceux à approfondir et ceux à commencer. La qualité visuelle AAA photoréaliste reste un objectif de production. Le projet Unreal est en préproduction. Sa compilation et son fonctionnement sous UE 5.6 restent à valider.

## Documentation

- [Guide web, commandes et tests](web/README.md)
- [Prototype en terminal](docs/PLAYABLE_PROTOTYPE.md)
- [Bible gameplay et univers](docs/GAME_DESIGN.md)
- [Packs de contenu](docs/CONTENT_PACKS.md)
- [Architecture et production](docs/TECHNICAL_DESIGN.md)
