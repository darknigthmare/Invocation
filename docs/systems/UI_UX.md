# UI/UX
Écrans : accueil, création de partie, profils de packs, accessibilité, pause, inventaire, grimoire, bestiaire 3D, recettes, atelier, plan, construction, surveillance, marché, relations, journal, sauvegardes.
HUD minimal : réticule contextuel, objet tenu, quantité, danger immédiat. Mode assisté optionnel : objectifs, diagnostics, besoins, navigation. Interactions souris/manette remappables, maintien ou bascule, taille texte, contraste, sous-titres, réduction mouvement.
Grimoire : recherche, filtres famille/pack/rareté, recettes connues, hypothèses distinctes des faits, comparaison de résultats, historique. Bestiaire : individu/espèce, rotation, besoins, habitat, généalogie, photos, sons, notes.
Packs : installé/actif distincts, avertissement de contenu, aperçu des conséquences, confirmation de désactivation, alternatives et restauration. Aucun aperçu adulte lorsque filtre désactivé.
Tests UX : première invocation sans aide externe, récupération d'erreur, transfert, recherche d'ingrédient, désactivation pack, navigation clavier/manette, lisibilité à 1080p.

## Interface jouable · 0.15.0

Le viseur du hall s’entoure d’un losange quand le geste **E** est disponible. La fiole reste accompagnée de la dose. Au cercle, quatre pierres, le nom de la phase et la stabilité issue du génome occupent provisoirement le haut de la vue. L’accès au transfert reste disponible. Les lettres, l’ordre des pierres et la double bordure du temps actif complètent la couleur.

**Besoins et urgences du hall** détaille la satiété, la stimulation et la contamination en plus de l’énergie. Un point d’exclamation indique une valeur préoccupante. Une pression sur le résident ouvre la fiche. La cloche donne le nombre d’alertes et le détail de la première dans l’ordre du registre. Une panne indique le délai du relais actif ou le risque d’évasion selon l’occupation de la cellule. Le classement automatique par gravité reste à concevoir.

**Sous-titres des effets** décrit les temps du cercle et les quinze bruitages d’action ou d’alerte, même à volume nul. Les sons antérieurs du jeu ne disposent pas tous d’une légende. Les réglages du navigateur sont indépendants des réglages des automates, qui voyagent avec la partie.

## Lecture et commandes · 0.16.0

Ouvrir **Paramètres** depuis le menu principal ou la pause. La taille **Standard**, **Grand** ou **Très grand** change la typographie du menu, des panneaux et des indications du hall. Le contraste renforcé opacifie les fonds, renforce les contours et distingue les boutons activés. Les réglages conservent le cadrage de la caméra. Les compositions spécialisées et le texte dessiné dans les textures nécessitent encore une revue complète.

Dans **Souris, clavier et manette**, un bouton peut reprendre une action ou se désactiver. La souris dispose du clic droit, de la molette enfoncée et de deux boutons latéraux dans la vue 3D. Le clic gauche reste dédié au regard et aux manipulations. Les touches de déplacement et les douze commandes du clavier échangent leurs positions en cas de conflit. Les lettres indiquent les positions QWERTY. Sur AZERTY, les déplacements par défaut sont ZQSD. La course fonctionne par maintien ou bascule. Le retour aux commandes par défaut conserve le son et les choix de lecture.

Une manette exposée avec le profil standard de la Gamepad API dispose de dix commandes affectables. Activer la manette par une première pression. La croix fait défiler les commandes visibles. Haut et bas déplacent le focus. Gauche et droite modifient une liste ou un curseur. Dans les menus, **A** valide et **B** revient. En vue libre, le stick gauche marche, le droit tourne le regard et **A** interagit par défaut. La croix permet aussi de sélectionner le HUD. **B** quitte cette navigation. Les commandes de la pièce peuvent avoir priorité. La saisie de texte, les sélecteurs de fichiers et certains gestes précis nécessitent encore un périphérique adapté.

Ces options sont enregistrées par site et profil du navigateur. Les transferts de partie préservent les commandes du destinataire. Une perte de focus ou le passage au menu libère les déplacements. [Le parcours Chromium](../../web/access_smoke.py) simule une manette standard. Restent à contrôler le confort en main, les pilotes réels, la navigation dans les ateliers et la lisibilité des écrans denses avec des joueurs.
