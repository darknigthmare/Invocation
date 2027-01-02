# Abyssarium · Édition web 0.18.0

Prototype solo à la première personne, en français. Le client Three.js utilise WebGL 2 et les modules Python simulent le monde. Le jeu fonctionne hors ligne une fois compilé. Dans l’archive prête à jouer, suivre le fichier `LIRE-MOI.txt` à la racine.

**Mise à jour depuis 0.1.0, 0.2.0, 0.3.0, 0.4.0, 0.5.0, 0.6.0, 0.7.0, 0.8.0, 0.9.0, 0.10.0, 0.11.0, 0.12.0, 0.13.0, 0.14.0, 0.15.0, 0.16.0 ou 0.17.0** — Consulter [Sauvegardes](#sauvegardes) avant de lancer une nouvelle installation.

Pour découvrir cette version, essayer [les quatre temps du cercle](#les-quatre-temps-du-cercle), [la Volière des songes](#la-volière-des-songes), [les Marées de verre](#les-marées-de-verre), [le Sas des doubles](#sas-des-doubles), [le Creuset astral](#creuset-astral), [le Salon des murmures](#salon-des-murmures), [l’Aile de verre](#aile-de-verre), [La première garde](#la-première-garde), le [Comptoir des Brumes](#comptoir-des-brumes), la [balance](#balance-dapothicaire), la [Crypte des Échos](#crypte-des-échos), la [Nurserie astrale](#nurserie-astrale), la [Serre des Veilles](#serre-des-veilles) et les [automates](#automates-et-registre). Les [commandes](#commandes) et les [réglages graphiques](#image-et-performances) permettent d’adapter l’exploration.

**Les eaux du Trèfle.** Ouvrez les Marées de verre avec **F**. Versez l’ichor, tracez trois boucles dans le même sens autour du centre ou choisissez le modèle **3**. Une raie à quatre yeux révèle le cinquième feuillet. Avec **U → Aménager → Verrière**, ajoutez un accès aux Marées. Dans la Volière (**Maj + N**), observez la lune à la surface du bassin. Les options graphiques permettent de régler séparément les reflets plans, l’occlusion ambiante et le halo lumineux.

Les gestes de l’atelier sont détaillés dans [les Marées](../docs/systems/TIDE.md), [les livraisons](../docs/systems/DELIVERY.md) et [l’aile de verre](../docs/systems/WING.md).

## La relève des Veilleurs

Ouvrez **La première garde → Personnaliser une relève**. Choisissez deux ou trois failles, une panne éventuelle et le stock de cristaux. Dans l’aile de verre (**U**), lancez la ronde de Myr, activez Éclat et avancez d’une heure. Si trois failles menacent, laissez passer une deuxième heure. Revenez en galerie, rétablissez le courant si nécessaire, terminez chaque sceau et réclamez la prime de 40 crédits. Le temps automatique attend la première ronde ou la première avance manuelle. **Ma garde** indique la prochaine action. Un seul cristal est utilisé par intervention double.

Dans le grimoire, comparez les blasons des packs actifs. Dans la lignée, les nouveaux hybrides indiquent si un caractère correspond à un parent ou aux deux. Le mode photo restitue le maillage complet.

## La résonance des salles

**Au casque.** Activez **Son 3D et réverbération**. Déplacez-vous de part et d’autre du cercle. Les bruits du monde se déplacent avec la caméra. Le retour des murs, le timbre des pas et le souffle de la pièce changent entre le sanctuaire, la serre et la crypte. Les sons des menus restent centrés.

**Au cercle.** Observez les ailes du diablotin, les appuis du cerbère et le bord du voile spectral. La couronne temporaire se fragmente en 42 éclats. Elle se reforme lors de la prochaine invocation. La maçonnerie et les objets de la partie restent en place.

**Dans Paramètres.** Choisissez la taille du texte, le contraste et **Souris, clavier et manette**. Les raccourcis de ce guide sont ceux d’origine. La touche de course peut basculer entre marche et course. La [fiche des commandes](../docs/systems/UI_UX.md) explique la navigation à la manette standard et ses limites.

**Pour mesurer la fluidité.** Activez **Mesure des temps d’image**, reprenez la partie puis ouvrez **Pause → Paramètres → Exporter le relevé JSON**. Le [protocole](../docs/TECHNICAL_DESIGN.md) décrit le calcul et le périmètre des résultats. L’export ne contient ni sauvegarde, ni note, ni identifiant du matériel.

## Les quatre temps du cercle

Au sanctuaire, **3** ouvre le cercle. Validez Origine, Forme et Stabilisation puis invoquez. Les quatre losanges suivent les phases du [rituel](../docs/systems/AUDIO_VFX.md). Le nom et le pourcentage de stabilité viennent du génome. **E** permet de passer immédiatement au transfert. La sauvegarde enregistre la naissance avant le premier effet. Recharger ne rejoue aucune phase.

Dans **Paramètres**, activez **Sous-titres des effets** même à volume nul. **Effets sonores** et **Ambiance** sont deux niveaux relatifs au volume général. **Atténuer les éclats du cercle** conserve le mouvement. Couper **Effets de mouvement** montre directement le résident. **Besoins et urgences du hall** ajoute la satiété, la stimulation, la contamination et le détail de la première alerte au HUD.

Avec **B**, choisissez la cellule avant de régler un appareil installé. Le distributeur agit **sous** 25, 35 ou 50 % de satiété. Le purificateur se déclenche **dès** 20, 35 ou 50 % de contamination. Le relais rétablit le courant après 1 ou 2 heures de panne. Les anciens réglages valent respectivement 35 %, 35 % et 2 h. Le changement est gratuit et prend effet à l’heure de simulation suivante. Les choix sont conservés par cellule dans la partie. Les préférences sonores et visuelles restent sur l’appareil.

## Édition autonome hors ligne

L’archive **Abyssarium-Portable** contient le site autonome et un lanceur local. Décompresser le dossier puis ouvrir **Jouer.cmd** sous Windows, ou exécuter `python3 -B standalone.py --open` sous macOS ou Linux avec Python 3.12. Le navigateur ouvre `http://127.0.0.1:4173/`. Garder le terminal ouvert. Lancer le jeu à la même adresse dans le même profil pour retrouver la partie. **Ctrl+C** arrête le lanceur.

Le lanceur sert les fichiers du jeu sur la machine. La simulation tourne dans le navigateur, comme sur Vercel. Il est donc possible d’y importer une partie exportée depuis le site. L’archive **Abyssarium-Web** utilise le serveur de simulation Python avec sa propre clé. L’archive **Abyssarium-Autonome** contient uniquement le site à héberger.

Pour recréer l’archive avec lanceur depuis `web/`, exécuter `npm run build:static` puis `python -B standalone.py --archive ../Abyssarium-Portable-0.18.0.zip`. Choisir un nouveau nom si le fichier existe déjà. Refaire `npm run build` avant de revenir au serveur de simulation.

## Déploiement sur Vercel

1. Dans Vercel, importer le dépôt GitHub `darknigthmare/Invocation` ou connecter le dépôt au projet existant dans **Settings → Git**. Choisir la branche de production `main`. Conserver la racine du dépôt comme **Root Directory**, car le moteur a besoin des répertoires `data` et `prototype`.
2. Laisser le préréglage **Other** et les commandes de [vercel.json](../vercel.json). Le site distribue uniquement `web/dist`. Les futurs envois à `main` déclenchent un déploiement lorsque l’intégration Git est active. Un déploiement temporaire de la CLI doit être rattaché à un compte Vercel avant son expiration. Ce rattachement et la connexion Git sont deux opérations distinctes.
3. Vérifier la page d’accueil, ouvrir le grimoire et commencer une partie. Faire éclore un œuf depuis **N**, recharger la page puis choisir **Continuer**. Les images, le moteur, les polices et les données sont servis par la même origine.

Pour reproduire la compilation à partir de la racine du dépôt avec Node.js 24 et npm 11, utiliser les commandes suivantes.

```sh
npm ci --include=dev --prefix web
npm run build:static --prefix web
npm run preview:static --prefix web
```

Le premier chargement du grimoire ou de la simulation télécharge le moteur Pyodide 0.27.7 avec Python 3.12.7. Le navigateur doit prendre en charge WebGL 2, WebAssembly, les Web Workers et le stockage local. Les fichiers compilés nécessitent un serveur HTTP ou HTTPS qui fournit le type `application/wasm`. Le worker appelle la même simulation que le serveur local. La partie et la clé de profil restent dans le navigateur. Cette protection locale ne garantit pas l’intégrité face au propriétaire de l’appareil.

**Avant de changer de domaine**, [exporter les parties à conserver](#transférer-une-partie). Un autre navigateur, une autre origine, un domaine personnalisé ou un nouvel aperçu ne reprennent pas automatiquement la partie. Les sauvegardes locales signées par le serveur Python restent associées à cette installation. Ne jamais copier `web/.runtime` dans un répertoire publié.

Pour tester l’édition autonome depuis `web/`, lancer `python -B static_smoke.py` après `npm run build:static`. Le test exige Chromium et Playwright. Il refuse les requêtes à une API de jeu ou à un domaine externe et vérifie la reprise avec de nouveaux workers. Les deux modes de compilation remplacent le contenu de `dist`. Refaire `npm run build` pour revenir à l’édition locale.

## Lancer depuis les sources

Prérequis testés sous Linux avec Python 3.12, Node.js 24 et npm 11. Un navigateur récent avec accélération matérielle est conseillé. Depuis la racine du dépôt, exécuter les commandes suivantes.

```sh
cd web
npm ci
npm run build
python -B server.py --open
```

Le serveur écoute sur `http://127.0.0.1:3000`. Garder le terminal ouvert et utiliser Ctrl+C pour l’arrêter. L’option `--open` ouvre le navigateur par défaut. Sans cette option, utiliser l’adresse affichée. Pour modifier le client à chaud, laisser le serveur Python actif et lancer `npm run dev` dans un second terminal depuis `web/`. Vite relaie les appels vers le serveur Python. Pour un hébergement statique, utiliser la commande `npm run build:static` décrite plus haut.

## Premiers pas

1. Choisir **Nouvelle partie**. Le personnage commence avec 500 crédits et un assortiment de huit ingrédients. Appuyer sur E face au cercle.
2. Conserver le diablotin INF-3, l’obsidienne spectrale et la graine 42. Activer les trois glyphes séparément ou les relier d’un seul geste dans **Tracer à la main**. Invoquer. Pour essayer les affinités, sélectionner la première option du champ Archétype à l’invocation suivante.
3. Appuyer sur E pour transférer le diablotin dans l’enclos physique. Dans **Habitats → Soins**, le nourrir, jouer avec lui, le soigner et avancer de dix cycles. Récolter la cendre infernale et la vendre au marché, ou la réserver pour une invocation.
4. Fermer le panneau avec Échap, appuyer sur C et encaisser la prime **Première ration**. Consulter **Grimoire → Études** pour progresser jusqu’à l’hybridation. Le journal conserve les cent dernières créations avec leurs graines et compositions. La graine saisie sert à reproduire le rituel. La valeur longue du génome correspond au résultat calculé.
5. Fermer le panneau et ouvrir le plan avec **M**. Les seize destinations donnent accès aux salles et au portail. Depuis le menu principal, **La demeure** permet de choisir directement une salle. Cette entrée reprend la sauvegarde automatique si elle existe. Une traversée en cours reprend dans la dimension visitée.

## La Volière des songes

1. Dans **La demeure**, choisissez **Songes**. Pendant la partie, **Maj + N** ouvre la volière. **N** ouvre la nurserie et son œuf astral. Les trois nids et l’œuf peuvent mûrir en même temps.
2. Sélectionnez les nids avec **1**, **2** et **3**, ou en touchant les supports. Choisissez **Lune**, **Soleil**, puis **Étoile**, de gauche à droite. Tisser une chrysalide consomme une chitine évolutive et un gel morphogène. La graine détermine le génome avec la robe.
3. Le symbole souligné est la prochaine lumière attendue. Glissez sur les nids ou utilisez **←** et **→** pour tourner le prisme. **A** donne un conseil. Avec cette disposition, réglez le premier nid sur **Lune → Lune → Étoile → Soleil** et avancez d’une heure à chaque fois. **E** confirme l’action du nid. Une lumière différente suspend sa progression.
4. L’horloge automatique est en pause dans la volière. **Avancer 1 h** fait évoluer toute la demeure. Vous pouvez aussi sortir et laisser les nids travailler pendant vos autres activités. Les acquisitions sont enregistrées, même en cas d’interruption.
5. Ouvrez la chrysalide et réclamez 95 crédits. Une nouvelle volière coûte 100 crédits. Dans le carnet, **Retrouver** montre le papillon existant et **Reproduire** prépare une nouvelle incubation dans un nid libre. Après deux naissances, choisissez **Ballet**. La vue privilégie trois robes différentes si elles sont disponibles.

Le [guide de la volière](../docs/systems/DREAM.md) explique le mécanisme et les quatre pages du carnet. **F8** conserve une photo sans interface.

## Les Marées de verre

Avec **F** hors du Salon des murmures ou **La demeure → Marées**, ouvrez la verrière. Dans **Atelier → Préparer**, la même entrée mène aux deux fioles. L’horloge automatique reste en pause pendant le rituel et l’observation des raies.

1. Glissez le curseur jusqu’à **30 ml** d’ichor. La fiole de droite apporte les **70 ml** d’ectoplasme. Tournez la roue dans le sens des aiguilles d’une montre, quatre tours au total. Pour corriger, revenez en arrière ou utilisez **−** et **+**. Le bandeau indique la robe, la queue et la pollution.
2. Choisissez **Tracer le sceau**. Dessinez un anneau sur la lentille, en plusieurs gestes si besoin. Le nom du motif et ses caractéristiques confirment la reconnaissance. **1** et **2** fournissent un anneau ou un huit. **E** valide. Un sceau accepté utilise **une obsidienne spectrale** et **100 ml** de liquide. Les fonds de fiole sont communs au Creuset et à la verrière.
3. Réclamez les **85 crédits** puis bâtissez un bassin pour **80 crédits** et installez votre raie. Chaque tour d’écart avec quatre ajoute dix points de contamination à la raie lors de sa toute première installation. L’annulation dans le sas conserve cette conséquence pour le transfert suivant.
4. Retournez à **Mélanger** et essayez **70 ml** d’ichor et un huit. Ce mélange termine les deux flacons entamés. **Banc** présente jusqu’à trois de vos raies, y compris celles qui attendent un bassin. Avec **Portrait**, glissez pour examiner les nageoires et prenez une photo avec **F8**. Retrouvez vos recettes depuis l’icône du livre ou dans **Grimoire → Journal → Atlas des marées**.

Le [guide des Marées](../docs/systems/TIDE.md) détaille les combinaisons, l’origine des traits du génome v7 et les quatre observations. Les gestes de dosage et de tracé sont sauvegardés à la fin de la manipulation. Un export **F2** depuis l’édition autonome permet de poursuivre sur une autre adresse.

## Sas des doubles

Avec **X** ou **La demeure → Sas**, retrouvez votre résident parmi deux images identiques. Dans une demeure vide, invoquez un diablotin ou un fantôme contre une obsidienne spectrale. Choisissez un résident, puis sa cellule pour une inspection ou une autre destination pour un transfert. La réservation bloque les déménagements concurrents jusqu’à la fermeture du sas ou l’annulation.

1. Relevez l’empreinte au-dessus des portes. Balayez les deux silhouettes au doigt ou à la souris pour révéler leurs signes. **Prisme** ou **Q** fait la même mesure.
2. Appuyez sur **Pouls** ou **E**. La série de gauche précède celle de droite. Le nombre de battements reste inscrit sous chaque silhouette. Choisissez le côté qui correspond à l’empreinte avec **←** ou **→**. Après une erreur, reprenez les deux mesures.
3. Examinez le Ravisseur de voix avec le bouton en forme d’œil. Faites glisser pour le tourner. **F8** prend un portrait et **Échap** ramène aux deux portes.
4. Appuyez sur **E** pour chaque étape. Vous pouvez sauvegarder avec **F2**, reprendre après une panne ou annuler avec la croix. Seule la fermeture change la cellule du résident. Réclamez les **75 crédits** du contrat.

Le livre ouvre le **Registre du sas**, également accessible dans **Grimoire → Journal**. Lisez les [trois billets](../docs/systems/MIRROR.md#lire-les-trois-billets-de-la-veilleuse) de la première veilleuse en examinant les trois morphologies disponibles dans **La première garde**. Le temps automatique est suspendu dans le sas. Les failles restent actives après une inspection.

## Creuset astral

Avec **Y** ou **La demeure → Creuset**, choisissez l’ichor pour des écailles de braise ou l’ectoplasme pour des écailles vert-de-gris. Glissez vers le bas pour verser. Relâchez pour arrêter le débit. Les boutons **−**, **+** et **60 ml** servent à corriger la dose. Le bouton **Reste** règle la dose sur le fond de fiole quand il suffit pour une invocation. De 20 à 49 ml, la taille vaut 75 %. De 50 à 70 ml, elle vaut 100 %. Au-delà, elle atteint 125 %.

Choisissez **Tracer la couronne**. Reliez les étoiles, même en plusieurs gestes. De gauche à droite, la queue porte des épines. Dans l’autre sens, elle porte des plumes. Les boutons **1 → 5** et **5 → 1** tracent une couronne parfaite. Utilisez Tab puis Entrée au clavier. À partir de 90 % de précision, le dragon a quatre ailes. Les réglages de graine permettent de varier les traits. Le temps automatique est suspendu dans cette salle.

**Invoquer** consomme la dose et un cristal abyssal. Après 60 ml, il reste 40 ml dans une fiole neuve de 100 ml. Le Creuset utilisera ce reste en priorité. La prime unique de 65 crédits finance une partie des 100 crédits nécessaires à la volière. Après installation, le Salon des murmures s’ouvre. Revenez avec **Y** ou retrouvez la recette dans **Grimoire → Journal → Reproduire**. Consultez [les règles de la couronne](../docs/systems/CRUCIBLE.md) pour les seuils et la stabilité.

L’icône de livre ouvre **Le carnet du Creuset**. Découvrez ses quatre feuillets avec trois dragons. Essayez 60 ml d’ichor à 90 % de précision ou plus, puis les 40 ml d’ichor restants en sens inverse, enfin 80 ml d’ectoplasme. Comparez les recettes et les anatomies en 3D. Le carnet reste accessible dans **Grimoire → Journal**.

## Salon des murmures

1. Choisir **La première garde** pour une nouvelle partie avec trois résidents ou reprendre une partie contenant un spécimen en habitat. Appuyer sur **O** ou ouvrir **La demeure → Murmures**. Le temps automatique est suspendu pendant le dialogue.
2. Glisser le médaillon de son socle vers le cercle devant la créature. On peut aussi cliquer ou appuyer sur **1** (lune, repos), **2** (plume, jeu) ou **3** (soleil, calme). Une erreur laisse la demande en attente. Trois accords chargent un rappel individuel, utilisable après une fuite même si le courant est coupé.
3. Avec **D**, jouer à deux sur le même écran. J1 choisit un objet et J2 un besoin avec les flèches gauche (calme), bas (repos) et droite (jeu). Les deux rangées de boutons permettent aussi de partager un écran tactile. Seule une paire compatible présente un talisman.
4. Avec **F**, cadrer le portrait et guider le regard en faisant glisser le doigt. **F8** télécharge un PNG sans l’interface. Voir [le chapitre complet](../docs/systems/WHISPERS.md) pour le rappel et le retour en cellule.

## Aile de verre

1. Dans **La demeure**, choisir **Aile de verre**. La touche **U** y conduit directement hors expédition. Le personnage à capuche part du sas. Les ponts relient les pièces voisines. Un clic sur la pièce, une flèche ou les boutons du bas permettent de passer d’une pièce à l’autre.
2. **E** propose la prochaine étape de culture. Aller à la réserve, prendre une graine gratuite, rejoindre le vivarium et planter. Trois heures sous tension suffisent à l’orchidée. **T** permet d’attendre. Les résidents et les alertes suivent la même horloge.
3. Glisser le vivarium sur la veine violette en **C3** ou choisir **Aménager → C3**. L’action conserve les occupants et la plante. Le jeu refuse tout plan qui couperait le chemin du retour. La veine apporte une troisième obsidienne au moment de la récolte. Elle passe ensuite en B1 puis en A3. Le bouton **Veine** affiche le plan et les règles.
4. Au sas, couper le courant pour suspendre la croissance et la ronde. Les passerelles restent ouvertes. Retourner au sas et rétablir l’alimentation pour reprendre.
5. Avec **Myr → Commencer la ronde**, activer la sentinelle. À chaque heure alimentée, elle isole à distance la faille la plus urgente encore en avertissement ou avance d’un pont. Rejoindre la galerie avec **0** pour terminer le sceau à la main. Le [guide de l’aile](../docs/systems/WING.md) détaille sa tournée.

## La première garde

Pour découvrir les incidents dès le menu, choisir **La première garde** et lire le message de Sélène. **Prendre la garde** lance une nouvelle partie avec trois résidents, 430 crédits et une faille en chambre spectrale. Faire une sauvegarde manuelle de la partie actuelle avant ce nouveau départ. Les emplacements manuels restent disponibles.

1. Appuyer sur **E** ou toucher le fantôme au centre. Choisir **Isoler la faille** avant 21 h pour éviter le choc. Le temps est suspendu tant que le panneau reste ouvert.
2. Composer **Onde → Lune → Soleil** avec les boutons ou les touches **6, 1, 2** de la rangée numérique. Une erreur réinitialise les trois signes. Après une interruption, reprendre avec **0** puis **E**.
3. Nourrir un résident puis réclamer **Veilleur des seuils** dans les contrats avec **C**. **Ma garde** et le menu de pause indiquent la progression. Après le dernier objectif, poursuivre librement la partie.

## Galerie des Veilleurs

Dans une partie existante, choisir **Continuer**, rejoindre la galerie avec **0** et sélectionner une cellule occupée. La galerie montre jusqu’à trois résidents par travée, chacun derrière une vitre gravée. Glisser sur la scène pour déplacer la caméra. Toucher la vitre ou le nom du résident pour ouvrir sa fiche. Les flèches permettent d’inspecter les cellules voisines. Le bouton **Observer** referme la fiche. En portrait, la caméra cadre la cellule choisie.

Pour **Provoquer une faille**, il faut un résident dans une cellule alimentée, avec son pack actif. Après trois heures de jeu sans isolement, la faille s’ouvre et le résident présent à cet instant reçoit jusqu’à 20 points de contamination supplémentaires. Isoler avant l’ouverture évite le choc. Les trois signes sont propres à la cellule et à l’heure. L’isolement et la fermeture restent possibles en cas de panne, de transfert, d’évasion ou de pack désactivé. Les soins et le nettoyage sont indépendants du scellement. Le registre permet de retrouver les différentes alertes en parallèle. Voir [le chapitre de la galerie](../docs/systems/GALLERY.md).

## Comptoir des Brumes

1. Appuyer sur **9** ou ouvrir le plan avec **M** et choisir **Comptoir**. Appuyer sur **E** pour passer commande. La fiche de chaque produit du marché propose aussi la livraison. L’achat immédiat reste disponible.
2. Choisir deux obsidiennes spectrales. Le prix livré est de 12 crédits au lieu de 16. Le paiement réserve les deux unités du marchand. Dans **Colis**, sélectionner le lot pour l’annuler et récupérer les crédits tant qu’il voyage, ou attendre quatre heures. Les autres systèmes avancent aussi.
3. À l’arrivée, ouvrir le coffre avec **E** ou en cliquant dessus. Les cabochons du couvercle indiquent la quantité du lot. Répéter le geste pour ranger les deux unités en réserve. Le panneau **Colis** propose les mêmes commandes.
4. Appuyer sur **C** et encaisser la prime **Première livraison** de 30 crédits. Le premier achat de cet exemple porte le solde de 500 à 488 crédits. Après la prime, le solde atteint 518 crédits.

Chaque lot contient de une à dix unités d’un seul produit. Trois produits différents peuvent voyager en parallèle. Le délai dépend du niveau de l’ingrédient, de 4 à 10 heures de jeu. Tout lot livré ou ouvert attend son rangement. Le [chapitre du comptoir](../docs/systems/DELIVERY.md) détaille les règles économiques.

## Balance d’apothicaire

Depuis la demeure, **V** reprend la dernière pesée ou propose le produit en main ou sélectionné. Les fiches de la réserve permettent de choisir un produit précis. Le rituel propose aussi la balance. Régler le poids cible sur le plateau gauche et l’ingrédient sur le droit en cliquant sur les plateaux, ou avec les boutons **+** et **−**. **Maj** inverse le geste. Faire glisser pour pivoter et **F8** pour photographier.

Un poids de 10 g représente une unité de jeu. Le repère devient turquoise à l’équilibre. **Fixer la dose** remplace la quantité au cercle pour cet ingrédient uniquement. **Échap** suspend la pesée, **Annuler la pesée** efface son brouillon. Une variation du stock limite la mesure au disponible. Seule l’invocation consomme le mélange.

## Crypte des Échos

1. Dans la demeure, appuyer sur **8** ou choisir **Crypte** dans le plan. La galerie est accessible dès le début. Pour restaurer un écho, il faut d’abord un résident dans une cellule alimentée.
2. Appuyer sur **E** pour cadrer le reliquaire et choisir une empreinte. À gauche, lire le symbole recherché pour chaque anneau. À droite, changer le symbole avec les flèches. Chaque anneau aligné reçoit une coche.
3. En quittant le panneau avec **Observer**, les symboles demandés restent visibles en haut à gauche, de l’anneau intérieur à l’anneau extérieur. Toucher un anneau directement sur le mur le fait avancer d’un cran. **Maj + clic** inverse le sens. Appuyer sur **E** pour revenir au panneau. **Délier le sceau** efface les réglages sans dépense.
4. Choisir **Restaurer l’écho** pour dépenser une obsidienne spectrale et une essence ectoplasmique. Au cercle, appuyer sur **E**. Une seule créature occupe chaque cellule. Si nécessaire, choisir **Bâtir** et construire un habitat compatible avant le transfert.
5. Avec **L** ou **Grimoire → Lignées**, suivre un lien de filiation ou d’écho. Le bouton de comparaison à côté d’un nom ouvre le sujet et cet individu dans le studio. Le résident sélectionné dans les habitats reste inchangé pendant la consultation.

La crypte conserve un seul sceau en cours. Un original ne peut donner qu’un seul écho. Un écho ne peut pas servir de source. L’empreinte d’un pack désactivé reste en veille jusqu’à sa réactivation. Le [chapitre de conception](../docs/systems/CRYPT.md) précise les règles.

## Reprendre un tracé

Dans **Rituel → Tracer à la main**, relier les trois glyphes en un ou plusieurs gestes. Un point bleu indique le dernier point du trait. Repartir de ce repère ou choisir **Recommencer** pour supprimer le brouillon. Avec le clavier, atteindre les glyphes par **Tab** et les valider avec **Entrée** ou **Espace**. Le panneau affiche les noms des glyphes manquants.

Un brouillon de 300 points au maximum peut coexister avec un trait déjà validé. Seul un nouveau tracé complet remplace celui-ci. Une sélection manuelle de glyphes depuis le panneau du rituel annule le brouillon. La saisie du dessin ne prélève aucun ingrédient.

## Nurserie astrale

Utiliser **N** ou **Atelier → Nurserie** pour choisir un œuf et sa graine. Les matériaux indiqués sont prélevés une seule fois, à la mise en incubation. Les heures de jour comptent de 6 h à 18 h et celles de nuit de 18 h à 6 h. Le jeu conserve les heures déjà acquises, même après rechargement.

| Espèce | Jour | Nuit | Éclosion possible pour un départ à 18 h |
| --- | ---: | ---: | --- |
| Diablotin INF-3 | 3 h | 3 h | Le lendemain à 9 h |
| Cerbère INF-4 | 4 h | 2 h | Le lendemain à 10 h |
| Fantôme SPE-1 | 2 h | 4 h | Le lendemain à 8 h |

Observer la coquille en 3D ou avancer par étapes avec l’horloge. **Attendre** avance aussi les besoins des résidents et les pannes. Choisir **Faire éclore** quand les deux jauges sont pleines. Le nouvel individu apparaît au cercle. Utiliser **E** pour choisir une cellule compatible et **C** pour encaisser la prime de première éclosion. Le journal conserve la graine et l’origine de la créature.

## Serre des Veilles

1. Appuyer sur **7**. Choisir **Vasque I**, ou s’en approcher et appuyer sur **E**. Sélectionner **Lys de lune**. Les trois vasques sont indépendantes.
2. Choisir **Attendre** pour atteindre la floraison. Un lys planté à 18 h, heure initiale, est prêt à 22 h. Fermer le panneau pour observer la serre. Le plan signale les récoltes disponibles.
3. Rouvrir la vasque puis choisir **Récolter**. Les ingrédients rejoignent la réserve. Le lys gratuit reste disponible même avec un solde nul. Vendre sa récolte permet de financer les autres variétés.

| Essence | Coût en crédits | Croissance doublée | Récolte |
| --- | ---: | --- | --- |
| Lys de lune | 0 | de 18 h à 6 h | 2 obsidiennes spectrales |
| Rose de braise | 3 | de 6 h à 18 h | 3 cendres infernales |
| Aster céleste | 5 | de 5 h à 8 h et de 17 h à 20 h | 2 cristaux abyssaux |

Un cycle représente une heure dans le jeu. Le bonus dépend de l’heure au début du cycle. **T** ouvre l’horloge et permet d’avancer de 1, 3, 6 ou 12 heures, ou de rejoindre l’aube ou le soir. **Chaque heure d’attente passe aussi pour les résidents et les pannes.** Les floraisons restent disponibles jusqu’à la récolte.

## Reliques

Ouvrir **Atelier → Reliques** avec la touche 2 puis l’onglet **Reliques**. Examiner un modèle en 3D, sélectionner ses matériaux manquants pour consulter le marché, puis **Forger** et **Équiper**. Une seule relique est active à la fois. Changer d’équipement conserve les trois objets.

| Relique | Prix et matériaux | Effet |
| --- | --- | --- |
| Sablier des Veilles | 25 crédits, 2 obsidiennes spectrales et 1 cendre infernale | Lors de la plantation, ajoute un point de croissance par heure jusqu’à la floraison. Un lys planté à 18 h fleurit à 21 h, même si on range ensuite le sablier. |
| Anneau des Failles | 40 crédits, 2 cristaux abyssaux et le premier ingrédient des Îles du Néant | Accorde 90 crédits au retour avec les trois éclats. |
| Miroir de givre | 30 crédits, 1 obsidienne spectrale et le premier ingrédient du Givre éternel | Chaque soin manuel accorde 5 points de confiance au lieu de 2, jusqu’à 100. |

## Automates et registre

Appuyer sur **B** ou choisir **Habitats → Cellules → Automates de la cellule**. Vérifier la cellule sélectionnée avant l’achat. L’équipement y reste si le résident change. Chaque automate est actif dès son installation. On peut le désactiver et le réactiver gratuitement. Les interventions ne consomment ni crédits ni ingrédients.

| Automate | Prix en crédits | Intervention par défaut |
| --- | ---: | --- |
| Distributeur | 55 | Sert une ration sous 35 % de satiété, si la cellule est alimentée. |
| Purificateur | 65 | Retire jusqu’à 40 points de contamination dès 35 %, si la cellule est alimentée. |
| Relais de secours | 95 | Rétablit le courant au deuxième cycle de panne, avant une évasion. |

Pour vérifier le relais sans risquer un résident, l’installer dans une cellule libre. Choisir **Cellules → Couper le courant → +3 cycles**. Fermer le panneau, puis consulter **Plan → Registre**. Les 64 derniers événements s’affichent du plus récent au plus ancien. Le registre conserve les floraisons, les récoltes, les réglages et interventions des automates ainsi que les alertes de contamination, les coupures, les évasions et les reconfinements.

La cloche rouge signale une coupure, une forte contamination ou une évasion. Cliquer sur l’alerte dans le registre ou l’horloge ouvre directement la cellule ou la fiche concernée.

Sans relais actif, trois cycles consécutifs de panne suffisent à provoquer une évasion. Rétablir le courant, sélectionner le spécimen échappé dans **Habitats → Soins**, puis le reconfiner.

## Expéditions

1. Depuis la demeure, ouvrir le portail avec P ou 6. Choisir **Les Îles du Néant**, **Les Forges écarlates** ou **Le Givre éternel**. Le menu principal propose aussi **Expéditions**. Il reprend la sauvegarde automatique si elle existe, y compris une traversée en cours.
2. Lire la forme du monde sur la mini-carte : une ronde dans le Néant, une nef et ses chapelles dans les Forges, des lacets puis une boucle dans le Givre. Marcher vers les éclats ou appuyer sur E pour suivre la piste. Reprendre la main en se déplaçant ou en tournant la caméra. Une fois à portée, appuyer sur E pour recueillir un ingrédient.
3. Le dernier éclat est protégé par un astrolabe. Sélectionner les anneaux I, II et III à tour de rôle. Les faire pivoter avec les flèches gauche et droite pour placer les chiffres sous la pointe dorée. **Alignement assisté** effectue ce réglage automatiquement. Choisir **Libérer l’éclat**.
4. Consulter **Butin** pour vérifier les prélèvements. Pour rentrer, choisir **Sanctuaire** puis **Rentrer au sanctuaire**. Un retour avec les trois éclats rapporte 60 crédits, ou 90 avec l’Anneau des Failles. Un retour anticipé conserve les ingrédients déjà collectés. Pendant la traversée, les résidents évoluent, les fleurs poussent et les automates restent en service. Rentrer à la demeure pour récolter ou intervenir sur une cellule.

## Créatures et contrats

Dans **Habitats → Identité**, donner un nom de 32 caractères maximum, consigner une note de terrain de 500 caractères au maximum, consulter la mémoire récente et retrouver les parents d’un hybride. Dans une cellule alimentée, **Nourrir** remonte la satiété sans consommer d’ingrédient, **Jouer** stimule le spécimen et **Repos** restaure son énergie. Jouer exige au moins 10 points d’énergie. Varier les interactions renforce la confiance. Sous 25 % de satiété ou de stimulation, le stress augmente.

Avec deux spécimens issus de packs actifs, choisir **Comparer en 3D** dans **Grimoire → Journal** ou **Habitats → Identité**. Changer l’un des sujets avec les listes, pivoter ensemble avec la souris ou les flèches et consulter **Comparer les traits → Différences seules**. Échap ferme d’abord le tableau puis la visionneuse. Le temps reste suspendu pendant la comparaison.

Les dix **Études** font progresser le rang. Les vingt **Contrats** offrent chacun une prime à encaisser une fois par partie avec **C**. Six portent sur le premier repas, l’élevage de deux archétypes différents pendant dix cycles chacun en habitat alimenté, la mutation, l’hybridation, une première expédition complète puis l’exploration complète des trois dimensions.

| Contrat | Objectif | Prime en crédits |
| --- | --- | ---: |
| La Volière des songes | Faire éclore un papillon des songes | 95 |
| Les Marées de verre | Invoquer une raie spectrale | 85 |
| Le Sas des doubles | Démasquer une imitation et terminer la traversée | 75 |
| Le Dragon des failles | Invoquer un dragon au Creuset | 65 |
| À l’unisson | Nouer un premier lien au salon | 55 |
| Architecte de verre | Récolter une première orchidée dans l’aile | 45 |
| Veilleur des seuils | Sceller une première faille dans la galerie | 40 |
| Première livraison | Ranger le contenu d’un coffre livré | 30 |
| Résonance retrouvée | Restaurer l’écho d’un résident | 50 |
| Première éclosion | Faire éclore un œuf astral | 45 |
| Première floraison | Récolter une première vasque | 25 |
| Herbier des Veilles | Récolter les trois variétés | 75 |
| Mécanique occulte | Équiper une cellule | 30 |
| Veille autonome | Obtenir la première intervention d’un automate | 45 |

## Commandes

| Commande | Fonction |
| --- | --- |
| ZQSD ou WASD, Maj | Marcher, courir |
| Glisser sur la scène, flèches | Regarder autour de soi en vue subjective |
| Maj + N | Volière des songes |
| F | Marées de verre hors du salon, portrait dans le salon |
| ← → / ↑ ↓ / E | Dose, brassage et validation à la verrière, hors du champ de saisie |
| 1 / 2 / Retour arrière | Tracer un anneau, tracer un huit ou effacer dans la verrière |
| X | Ouvrir le Sas des doubles |
| Q / E / ← → | Prisme, pouls ou étape suivante, choix du résident dans le sas |
| Y | Creuset astral et Dragon des failles |
| O / D / F | Ouvrir le salon, changer de mode solo ou duo et cadrer le portrait |
| U | Rejoindre l’Aile de verre |
| Glisser un module, flèches | Dans l’aile, déplacer un bâtiment ou marcher d’un pont |
| R puis ← ou → puis 1 à 9 | Dans l’aile, choisir une pièce et la placer de A1 à C3. Échap annule la sélection |
| E | Interagir, verser une fiole au cercle, suivre la piste ou recueillir un éclat |
| R, G | Tourner ou ranger une fiole prise en réserve |
| 1 à 7 | Rejoindre la réserve, l’atelier, le rituel, les habitats, le grimoire, le portail ou la serre |
| 8 | Descendre dans la crypte |
| 9 | Entrer au Comptoir des Brumes |
| 0 | Rejoindre la Galerie des Veilleurs |
| ←, → dans une fiche de la galerie | Examiner les cellules voisines |
| 1 à 6 dans une cellule isolée | Lune, Soleil, Étoile, Œil, Flamme ou Onde |
| V | Ouvrir ou reprendre une pesée |
| L | Explorer les lignées du grimoire |
| M | Ouvrir le plan de la demeure ou préparer le retour d’une expédition |
| N | Ouvrir la nurserie de l’atelier |
| T, B | Consulter l’horloge ou gérer les automates |
| Tab, I | Accéder à la réserve ou au marché |
| P, C | Ouvrir le portail ou les contrats |
| J, K, H | Ouvrir le grimoire, les études ou l’aide |
| F8 | Télécharger une photo PNG de la scène sans interface, y compris pendant une observation |
| F2, Échap | Sauvegardes, pause ou retour |
| Observer | Glisser pour pivoter, molette ou boutons pour zoomer |

Les raccourcis des salles fonctionnent dans la demeure quand les panneaux sont fermés. Les commandes tactiles offrent un disque de déplacement et des accès directs. Un cycle s’écoule toutes les douze secondes d’exploration. Les panneaux, l’observation et les onglets masqués suspendent cette progression. L’alimentation, le climat et la contamination influencent les résidents.

## Image et performances

La version 0.18.0 reprend directement les sauvegardes 0.17.0 dans chaque édition. Les options graphiques s’appliquent au navigateur et restent indépendantes de la partie.

**Ombres portées** et **Diffusion et rayons** se règlent séparément dans **Paramètres → Éclairage cinématique**. Pour comparer, essayer la qualité **Haute** dans la serre, puis couper les ombres. Regarder la rosace du sanctuaire en activant et en désactivant la diffusion. La couleur des membranes à contre-jour reste visible même en mode Performance. Avec **F**, rejoindre les Marées de verre et faire tourner la roue pour voir les projections. **Effets de mouvement** permet d’arrêter les gouttes. [Détails du rendu et budgets](../docs/systems/LIGHTING.md).

La lumière du sanctuaire et de la serre suit l’horloge. Pour comparer le jour et la nuit, appuyer sur **T**, choisir **Aube** puis avancer de six heures jusqu’à midi. Fermer le panneau et utiliser **F8** pour enregistrer une photo PNG sans interface, dans la limite de quatre mégapixels. Avancer de douze heures et reprendre la photo à minuit.

Dans **Paramètres**, la qualité **Adaptative** réduit la résolution si le rendu ralentit et la rétablit par paliers quand il retrouve sa fluidité. Les modes fixes vont de **Performance** à **Très haute**. **Éclairage cinématique** ajoute des halos, du contraste et un grain discret. Le traitement se coupe en mode Performance, à la résolution adaptative minimale, sur un navigateur dépourvu de l’extension WebGL `EXT_color_buffer_float` ou au-delà de 4,5 millions de pixels de rendu. En cas de saccades, essayer **Performance** et désactiver **Effets de mouvement**.

## Données et limites

- La simulation lit les catalogues du dépôt. Le marché reprend 384 ingrédients. L’atelier propose 4 recettes historiques et 48 expérimentales. Les prix et propriétés restent provisoires.
- Les 358 archétypes, dont 212 du noyau, partagent huit morphologies procédurales animées. L’affinité sans cible choisit entre INF-3, INF-4 et SPE-1. Le grimoire référence 105 capacités. Le pouvoir utilisable dépend de la morphologie. Certains traits du génome sont descriptifs.
- Les onze packs optionnels ouvrent des entrées du catalogue. Les modèles restent génériques et non explicites. Une désactivation préserve les individus et masque leur modèle jusqu’à la réactivation.
- Dans le sanctuaire, seul le spécimen sélectionné apparaît. Dans la galerie, chaque travée présente jusqu’à trois cellules. Les modèles les plus grands sont réduits pour tenir dans le volume. Le comparateur permet d’étudier leurs tailles relatives. Les autres individus continuent leur simulation. Le tracé assisté reconnaît trois nœuds. La manipulation comprend la fiole, le dépôt assisté, la balance et le coffre. La dose se règle avec + et − dans la vue en main. Le tracé vectoriel terminé est visible dans le journal. Seuls les trois sceaux activés interviennent dans la validation du tracé.
- La serre comporte trois vasques fixes. Les automates assurent trois tâches précises. Le joueur reste responsable du jeu, du repos, des réglages et des reconfinements. La simulation s’arrête quand le jeu est fermé.
- Chaque expédition a son plan de ponts, son décor et ses ingrédients, avec trois points de collecte. Les trois traversées partagent le même type d’astrolabe. Le dernier sceau se réinitialise si on le ferme avant de le résoudre. Les comportements des créatures reposent sur des règles et une mémoire limitée aux 32 dernières interactions enregistrées.
- Le menu, le plan et l’atlas utilisent des illustrations fixes. Le sanctuaire, la serre, la crypte, le comptoir, la galerie, les personnages et les effets en jeu sont créés par code. Les effets audio utilisent Web Audio. Les polices et bibliothèques sont embarquées.
- Il reste notamment à produire les modèles individuels, les salles extensibles, la physique complète, les animations avancées, la campagne et les contenus artistiques des packs. Les performances sur matériel cible, les manettes physiques et le projet Unreal Engine 5.6 restent à valider.

## Sauvegardes

Une sauvegarde automatique et trois emplacements manuels utilisent le stockage du navigateur. Fermer les panneaux et appuyer sur **F2** pour créer une sauvegarde manuelle, y compris dans la serre, la crypte, le comptoir, la galerie ou en expédition. Une nouvelle partie remplace la sauvegarde automatique et conserve les emplacements manuels.

Le serveur vérifie la signature de l’état du monde. Celui-ci comprend les cycles, les créatures, les stocks, les éclats acquis, les primes encaissées, les cultures en cours, les récoltes, les automates, les reliques, l’œuf, le sceau de la crypte, les commandes, le scénario, les failles, les signes déjà validés et le registre. Le navigateur conserve aussi les réglages, le carnet d’études, le journal des créations et la position en expédition, dans la serre, le comptoir ou la crypte. Dans la galerie, il conserve la cellule sélectionnée. La préparation conserve la pesée, la dose tenue, le mélange, l’archétype, la graine et les glyphes. Le brouillon du dessin est enregistré au relâchement du geste. Une fermeture brutale pendant le geste peut perdre les derniers points.

**État précédent** apparaît dans les sauvegardes quand une copie de secours est disponible. L’autosauvegarde tente de conserver la dernière version du monde avant modification, y compris les cycles automatiques. Une préparation seule ne fait pas tourner cette copie. L’espace libre du navigateur limite cette protection. Les emplacements manuels permettent de conserver une étape plus ancienne.

Pour reprendre une partie 0.1.0, 0.2.0, 0.3.0, 0.4.0, 0.5.0, 0.6.0, 0.7.0 ou 0.8.0, ou déplacer l’installation sur le même ordinateur, suivre ces étapes.

1. Avant de changer de version, ouvrir la partie dans l’ancien jeu et la conserver dans un emplacement manuel libre avec **F2**. Arrêter le serveur avec Ctrl+C et conserver l’ancien dossier. La clé privée `web/.runtime/save.key` est créée au premier démarrage. Garder cette clé confidentielle.
2. Si le jeu est décompressé dans un nouveau dossier, y copier le dossier caché `web/.runtime` de l’ancienne installation au même endroit **avant le premier lancement**. Préserver toute clé existante qui servirait à d’autres parties.
3. Utiliser le même profil de navigateur et la même origine, soit le même protocole, le même nom d’hôte et le même port. Le navigateur distingue `localhost` de `127.0.0.1` et le port de Vite du port 3000. Choisir **Continuer** ou **Charger une partie**.

Une partie issue de la 0.3.0 conserve notamment les plantations, les automates, les reliques et le registre. La nurserie commence vide avant la 0.4.0. La mise à jour depuis la 0.4.0 conserve l’œuf en cours. Le premier accès à la crypte se fait avec un sceau libre. Depuis les versions 0.1.0 et 0.2.0, la reprise initialise trois vasques vides, sans automate installé ni événement antérieur dans le registre. La version 0.2.0 conserve le nombre de cycles et les expéditions en cours. Si une sauvegarde 0.1.0 ne contient aucun compteur de cycles, l’horloge se fonde sur l’âge du plus ancien spécimen ou démarre au cycle zéro en son absence.

Les parties antérieures à la 0.13.0 conservent leur œuf astral et disposent de trois nids libres. Les parties antérieures à la 0.12.0 commencent sans brouillon de mélange et gardent les reliquats du Creuset. Les parties antérieures à la 0.11.0 commencent sans réservation ni rapport du sas. Les parties antérieures à la 0.10.0 conservent leurs stocks et commencent sans fiole entamée. Les parties antérieures à la 0.9.0 commencent sans lien de rappel. Les parties antérieures à la 0.8.0 reçoivent le plan de départ de l’aile et Myr au repos.

**Si la partie manque dans le menu**, vérifier le profil et l’adresse du jeu. **Si le serveur refuse la partie**, vérifier la clé d’origine avant de recommencer. La clé seule ne contient aucune partie. Supprimer les données du site ou quitter une session privée peut faire perdre les sauvegardes. Le serveur Python est prévu pour un usage local.

## Transférer une partie

**Si le stockage est saturé**, gardez le jeu ouvert. Libérez de l’espace sans supprimer les données du jeu, puis refaites une sauvegarde. Vérifiez le nom du résident et exportez une copie avant de fermer le navigateur. Après une saturation, une fermeture immédiate peut faire réapparaître la version précédente.

Depuis la version 0.6.0, ouvrir **F2** en exploration, ou **Charger une partie** dans le menu. Sélectionner la sauvegarde à exporter puis **Exporter**. Garder le fichier JSON avec ses notes de jeu privées. Exporter chaque emplacement séparément avant un changement d’appareil ou de domaine.

Sur le site de destination, choisir **Importer une partie** ou **Charger une partie** puis **Ouvrir un fichier de partie**. Contrôler l’aperçu, choisir un emplacement manuel libre et confirmer avec **Importer**. Ensuite, cliquer sur **Charger** dans l’emplacement choisi. L’import seul laisse intactes la partie courante et la sauvegarde automatique. Un remplacement manuel réclame une confirmation.

- Entre deux éditions autonomes, le navigateur de destination valide le monde importé puis crée une sauvegarde locale avec sa propre clé. Le site d’origine doit encore être accessible au moment de l’export.
- Dans l’édition avec serveur Python, le chargement exige la même clé de serveur. Les deux éditions utilisent des formats distincts.
- Utiliser HTTPS ou localhost. Le fichier contient les données de jeu en clair, sans la clé de profil. La somme de contrôle détecte la corruption accidentelle. Elle ne garantit pas la provenance. Importer uniquement ses propres fichiers de 3 Mio maximum.

## Vérification et distribution

Depuis `web/` dans les sources, exécuter `npm test` pour tester le serveur, les chemins sur les ponts, la reconnaissance de 5 000 tracés des Marées par JavaScript et Python et les travées de la galerie. Après `npm run build`, les parcours de jeu requièrent le module Python Playwright et Chromium. Chacun utilise un serveur éphémère, une clé temporaire et un profil isolé. Définir la variable `SCREENSHOTS` sur un dossier existant pour y conserver les captures.

| Commande depuis `web/` | Parcours |
| --- | --- |
| `python -B lighting_smoke.py` | Combinaisons d’éclairage, quatre qualités fixes, photos reproductibles, écran étroit et préférences |
| `python -B dream_smoke.py` | Trois chrysalides en parallèle, conseil, reprise tactile, éclosion, portrait et export |
| `python -B tide_smoke.py` | Brassage, huit interrompu, reprise mobile, portrait, contamination au premier transfert, fioles partagées, banc et reproduction |
| `python -B mirror_smoke.py` | Balayage, indices, erreur, reprise mobile, portrait, panne, traversée, prime et registre |
| `python -B crucible_smoke.py` | Verse, tracé libre, reprise mobile, volière, photo, fond de fiole et export |
| `python -B whisper_smoke.py` | Présentation 3D, refus, duo, reprise mobile, portrait, prime, fuite et rappel au cercle |
| `python -B wing_smoke.py` | Maquette 3D, déplacements, courant coupé, reprise sur mobile, récolte et prime |
| `python -B myr_smoke.py` | Ronde, reprise, isolement à distance, photo et fermeture manuelle |
| `python -B garde_smoke.py` | Départ scénarisé, reprise, trois objectifs, prime, annulation et passage à une deuxième travée |
| `python -B gallery_smoke.py` | Partie classique, trois résidents, deux failles, clic sur la vitre, erreur, reprise, écran étroit et clavier |
| `python -B delivery_smoke.py` | Commande, annulation, reprise en transit, clic sur le coffre, rangement unique et prime |
| `python -B weighing_smoke.py` | Clic sur les deux plateaux, sens inverse, reprise, annulation, consommation et largeur de 320 pixels |
| `python -B backup_smoke.py` | Export, aperçu et copie entre deux origines locales, annulation et refus de fichiers invalides. Aussi après compilation autonome |
| `python -B crypt_smoke.py` | Cadran en 3D, reprise, restauration, lignée, comparaison et deuxième cellule |
| `python -B trace_smoke.py` | Interruption, reprise sur mobile, perte de capture et clavier |
| `python -B smoke.py` | Rituel, transfert, soins, identité, photo et reprise |
| `python -B expedition_smoke.py` | Trois dimensions, collecte, astrolabe, reprise en traversée et retour |
| `python -B estate_smoke.py` | Plan, serre, attente, récolte, relais, coupure, registre, contrats et restauration de l’horloge et d’une floraison en cours |
| `python -B comparison_smoke.py` | Dosage, reprise de la préparation, comparaison de deux morphologies, photo, portrait mobile et copie de secours |
| `python -B relic_smoke.py` | Examen des trois reliques, forge, équipement, retrait et effet persistant du sablier sur une seule plantation |

En complément, `python -B lineage_smoke.py` contrôle les lignées avec des données synthétiques dans Vite. La version autonome reprend aussi le parcours de la crypte dans `static_smoke.py`.

Après `npm run build`, lancer `python -B feedback_smoke.py` pour contrôler les quatre phases, les sous-titres à volume nul et le transfert anticipé. `python -B device_smoke.py` vérifie les seuils dans deux pièces, une panne, la sauvegarde et la reprise.

Pour comparer strictement le menu à une version précédente, compiler séparément les deux éditions HTTP. Depuis le répertoire `web/` actuel, exécuter `python -B menu_smoke.py /chemin/ancien/web/dist /chemin/nouveau-dossier`. Le dossier de sortie doit être neuf. Les PNG montrent le menu hors numéro de version sur deux formats. Toute différence d’octets renvoie un code non nul. Les [observations de la 0.16.0](../docs/systems/QA_MATRIX.md#résultats-de-la-livraison-0160) détaillent la variabilité observée à largeur mobile. En cas d’écart, refaire la mesure à version constante avant de conclure.

Après `npm run build`, lancer `python -B access_smoke.py` pour tester le remappage et la navigation avec une manette simulée. `python -B audio_smoke.py` contrôle les canaux, les distances et la réverbération. Le [relevé de fluidité](profile_smoke.py) s’utilise avec `python -B profile_smoke.py --output hall.json`. Sur une machine sans GPU, `--software` vérifie uniquement la chaîne de mesure.

Le test `python -B interruption_smoke.py` provoque quatre fermetures d’onglet au cours de l’enregistrement automatique. Les reprises comparent les deux versions de sauvegarde, le journal, les seuils, les résidents et le stock. Un profil Chromium jetable permet de remplir le quota du navigateur, de libérer l’espace et de réessayer la sauvegarde. Un second onglet observe la propagation de la nouvelle écriture avant le redémarrage normal de Chromium. Après `npm run build:static`, ajouter `--standalone` pour utiliser le moteur WebAssembly. Le test ne remplit pas le disque de la machine.

Après compilation, `python -B package_game.py ../Abyssarium-Web-0.18.0.zip` crée l’archive portable avec les licences, la simulation, les données, le serveur, le lanceur et les ressources du client. La clé de sauvegarde et les parties sont exclues.

Contrôles du prototype depuis la racine du dépôt.

```sh
python -B -m unittest discover -s prototype -v
python -B tools/validate_catalogs.py
python -B tools/validate_abilities.py
python -B tools/validate_recipes.py
```
