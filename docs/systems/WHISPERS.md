# Le Salon des murmures

**Jouable dans la version web 0.9.0.** Le salon donne accès à un résident à travers la rosace de sa cellule. La rencontre n’occupe aucune place supplémentaire. Le courant de la cellule entretient le contact.

> Le soleil était pour moi. Je n’avais pas froid. Je voulais surtout savoir si tu resterais jusqu’au prochain coup de cloche.

## Écouter avant de choisir

Depuis **La première garde**, appuyer sur **O**. Sur écran tactile, toucher le fantôme dans la galerie puis choisir **Salon des murmures**. On peut aussi ouvrir **La demeure → Murmures**. Dans une partie classique, invoquer une créature puis la transférer dans un habitat. Le salon s’ouvre même si la demeure est vide et propose alors un point de départ.

Les flèches à côté du nom changent de résident. Les trois losanges au-dessus de la réplique comptent les réponses comprises. Dans la scène, saisir un médaillon et le relâcher dans le cercle qui apparaît devant le résident. Hors du cercle, un glissement rend le médaillon à son socle. Un clic simple, un bouton sous le socle ou une touche permettent aussi de faire l’offrande.

| Talisman | Besoin | Geste en solo ou pour J1 | Réponse de J2 | Effet |
| --- | --- | --- | --- | --- |
| Lune | Repos | 1 | ↓ | +20 énergie |
| Plume | Jeu | 2 | → | +25 stimulation |
| Soleil | Calme | 3 | ← | −15 stress |

Le résident choisit parmi les talismans encore inutilisés dans sa série. La fatigue, le manque de stimulation, le stress et la confiance influencent son choix. Son tempérament favorise l’un des objets et change ses mots. Le jeu comprend douze répliques de demande. Dans la première garde à 18 h, le fantôme cherche le soleil, le diablotin demande la lune et le cerbère veut jouer avec la plume.

Chaque accord donne trois points de confiance, dans la limite de 100. Le résident mémorise le repos, le jeu ou le soin reçu. Sa réaction dure deux heures de jeu. Aucun ingrédient ne quitte la réserve. Un refus laisse le même besoin en attente, même après une interruption. La progression et le rappel appartiennent à chaque individu. Un écho restauré commence sa propre relation.

Le temps automatique est suspendu dans le salon. Une attente volontaire avec **T** concerne toute la demeure et peut modifier une demande encore sans réponse. Une panne empêche une offre. Le joueur peut rétablir le courant depuis le salon. Les incidents de la galerie gardent leurs propres règles.

## Jouer à deux sur le même écran

Choisir **Jouer à deux** ou appuyer sur **D**. Le premier joueur choisit un objet, le second interprète un besoin. Les deux rangées tactiles permettent de se passer un écran. Au clavier, les chiffres et les flèches permettent de répondre dans les deux ordres. La première rangée qui a voté est verrouillée. Le jeu affiche une coche et attend le partenaire.

Si les réponses sont incompatibles, les deux choix s’effacent sans solliciter la créature. Si les réponses correspondent, le jeu transmet une seule offrande. Le résident peut encore la refuser. Changer de sujet, ouvrir un panneau, passer en portrait ou quitter le duo efface un vote isolé. Seules les actions terminées sont enregistrées. Une nouvelle session commence en solo. La coopération reste facultative et locale, avec un monde, un inventaire et une sauvegarde communs.

## Faire un portrait

Appuyer sur **F** ou choisir **Portrait** pour rapprocher l’objectif. Déplacer le doigt ou la souris en maintenant le bouton pour guider le regard. Le spectre oriente sa boussole et les trois têtes du cerbère suivent le même point. Les flèches permettent de comparer les attitudes sans quitter le cadrage. **F8** enregistre l’image 3D en PNG sans interface. **F** ou **Échap** rend la main au dialogue. Le portrait adapte le cadre à chaque morphologie. Pour mesurer les différences de taille, utiliser le comparateur du grimoire.

## Éprouver le lien

1. Dans la première garde, choisir le fantôme. Obtenir les trois accords et réclamer la prime unique **À l’unisson** de 55 crédits. Le solde passe de 430 à 485 crédits.
2. Choisir **Voir la cellule → Réglages**. En l’absence de relais, couper le courant de la chambre spectrale et avancer de trois heures. Le résident s’échappe.
3. Revenir au salon et choisir **Rappeler au cercle**. Le fantôme attend un transfert. La panne persiste et la faille éventuelle reste à traiter.
4. Rétablir le courant dans **Habitats**, transférer le fantôme et renouer le dialogue. Une nouvelle série de trois réponses recharge le rappel. La prime a déjà été versée.

Le rappel ne s’active que pour un fugitif lié. Un résident sans lien peut toujours être reconfiné par les moyens habituels. Désactiver un pack masque les demandes, les réactions et le portrait de ses résidents. Leur progression est conservée.

## Accord de verre sur deux écrans · J20

L’hôte ouvre **O → Deux écrans** sur le résident de son choix. Le partenaire ouvre **Première garde → Rejoindre un duo** depuis le menu. J2 n’a besoin d’aucune partie.

1. Sur le serveur Python, J1 choisit **Créer un code**. J2 saisit les dix caractères sur le même serveur. Un seul partenaire peut rejoindre la table dans les trois minutes. Le salon expire après quinze minutes de liaison. Chaque joueur peut aussi le fermer. Le serveur ne conserve que les derniers messages de la table en mémoire. Utiliser un réseau de confiance.
2. Sur l’édition autonome, J1 crée une invitation WebRTC. J2 colle l’invitation puis renvoie sa réponse de connexion à J1. J1 la colle et choisit **Relier les deux appareils**. Le canal direct fonctionne aussi depuis le serveur Python. Les sceaux de connexion peuvent contenir des adresses réseau. Les transmettre en privé. Le jeu n’ouvre ni micro ni caméra. Il n’utilise aucun serveur STUN ou TURN. Les réseaux qui empêchent la communication directe peuvent bloquer ce canal.
3. En cas de blocage, choisir **Échanger des lettres hors ligne** sur les deux appareils. J1 envoie le murmure, J2 répond, J1 peut renvoyer le reçu. Copier chaque lettre dans le champ du partenaire. Une lettre contient le texte de jeu, le solde de cristaux ou le besoin choisi, ainsi qu’un identifiant de tour. Les notes personnelles et la sauvegarde restent sur l’appareil.

L’hôte choisit un talisman. La partie enregistre ce premier choix et attend sans débiter le cristal. Le partenaire interprète le murmure. L’hôte confirme la comparaison. Deux réponses différentes permettent de recommencer. Une paire identique qui déplaît à la créature donne sa réaction habituelle. Seul un accord accepté dépense un cristal abyssal et donne cinq points de confiance, plafonnés à 100. Le duo sur un seul écran et le solo conservent leurs soins gratuits.

En cas de coupure, ouvrir une nouvelle liaison dans le même tour. Avec le même onglet, renvoyer le choix de J2. Le reçu du dernier tour reste consultable après la reprise. Un changement de cycle, une panne, une réponse solo qui a fait avancer le lien ou un autre tour invalident la comparaison. L’hôte peut annuler le premier choix et recommencer. Le monde de J1 fait foi. Jouer simultanément plusieurs copies d’une même sauvegarde produit des parties indépendantes, sans synchronisation générale.

### Vérifications

- Les [neuf paires](../../prototype/test_duplex.py) passent par une restauration portable avant la comparaison. Chaque résultat est rejoué dix fois après une seconde restauration. Panne, manque de cristal, rappel et réponses périmées sont contrôlés.
- Le [parcours à deux profils](../../web/duplex_smoke.py) coupe la connexion après le premier choix, recharge les deux navigateurs et renvoie le second choix. Trois renvois après le reçu ne produisent aucune nouvelle action de jeu. Un deuxième tour est joué par lettres.
- Après `npm run build` dans `web`, lancer `python -B duplex_smoke.py` pour le relais et `python -B duplex_smoke.py --webrtc --bundled` pour le canal direct avec le Chromium de Playwright. Les deux parcours ont été vérifiés avec des profils isolés sur la même machine. Le Chromium système ne proposait aucun candidat réseau WebRTC. Vérifier également deux appareils physiques sur un réseau local.
