# Dimensions et manifestations
Une dimension est une définition de règles, pas nécessairement une carte. Champs : ID, affinités, gravité locale, éclairage, audio, matériaux, familles compatibles, manifestation, ressources, risques, pack.
Modes : superposition locale, portail visuel, avatar partiel, micro-instance facultative. Chaque effet possède un volume borné et un état de restauration. Les transformations ne doivent jamais bloquer définitivement les accès essentiels.
Cycle : dormant, résonance, ouverture, manifestation, maintien, fermeture, résidu. Une interruption doit restaurer les collisions et la navigation. Les créatures déjà matérialisées conservent leur identité.
Dimensions initiales : abysse cosmique, labyrinthe, enfer organique, ombres, mycélium, biomécanique, néant, rêves, volcanique, aquatique, spectral, temporel. Extensions cyber, kawaii, humoristique et multivers selon packs.
Tests : fermeture pendant transfert, sauvegarde pendant superposition, effets imbriqués, désactivation pack, restauration des volumes, budget VFX.
## Trois plans

Chaque dimension possède son propre plan : une ronde dans le Néant, une nef dans les Forges, des lacets dans le Givre. Les formes, les mesures et les règles contrôlées sont dans le [level design](LEVEL_DESIGN.md). Le Carrefour des feux garde le plan en Y d’origine dans les trois mondes, car ses deux grilles sont modelées sur ces ponts.

## Carrefour des feux · J18

Depuis **Expéditions**, choisir une dimension puis **Carrefour des feux**. L’entrée ordinaire conserve sa piste à trois éclats et sa prime. Le carrefour propose une autre traversée. Les ponts se rejoignent au même îlot, autour d’une boussole suspendue. La piste mène au serment si la marche assistée est activée.

- À l’ouest, le **Cercle** relie chaque feu à ses deux voisins. À l’est, l’**Étoile** saute un feu dans chaque sens.
- Choisir une rive engage la traversée. Un levier inverse son feu et les deux feux reliés. Un second geste sur le même levier annule le premier. Un feu allumé porte une coche. L’indice facultatif recommande un geste sur un chemin minimal.
- Lorsque les cinq feux brillent, une seule grille libère la voie. Le butin de cette rive rejoint la réserve une fois. Le retour consigne le passage dans le grimoire et renouvelle la configuration pour la visite suivante. Aucun crédit de traversée complète n’est versé pour ce raccourci.
- Rentrer à tout moment par **Sanctuaire** annule un serment inachevé. La sauvegarde en cours conserve le choix, les leviers actionnés, le nombre de gestes, la position et la collecte. Une position de caméra sur une branche interdite ramène au palier de départ.

Les [tests de simulation](../../prototype/test_crossroads.py) reprennent chaque geste de 36 traversées, soit trois mondes, deux ponts et six motifs. L’[audit des plans](../../web/levels-audit.mjs) traverse la rive est après résolution des feux. Le [contrôle de navigation](../../web/test_bridges.js) vérifie la fermeture des rives et les 32 états de chaque constellation. Le [parcours de réception](../../web/crossing_smoke.py) traverse les deux ponts après une interruption sur le premier levier et vérifie le contenu exact du sac au retour.
