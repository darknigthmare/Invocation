# Sauvegarde et compatibilité
Séparer manifeste de partie, monde, inventaire, entités, habitats, événements, recettes, paramètres et registre de packs. UUID stables et versions de schéma. Écriture atomique avec sauvegarde précédente, contrôle d'intégrité et migrations testées. Ne jamais régénérer un phénotype existant uniquement depuis sa seed après mise à jour.
Packs : installed, enabled, filtered, missing. Désactivation transactionnelle : vérifier dépendances, bloquer nouvelles invocations, remplacer assets par alternatives neutres, conserver données originales, adapter habitats et recettes, enregistrer rapport. Réactivation restaure les données compatibles. Si aucune alternative valide, placer le spécimen en réserve dimensionnelle réversible.
Tags de contenu par asset, dialogue, animation et événement. Chibi toujours non sexualisé ; scènes sexualisées et violence graphique séparées. Filtres appliqués avant chargement des aperçus, pas uniquement au rendu final.
Tests : onze packs isolés, paires compatibles, tous actifs, désinstallation, retour version, corruption de fichier, sauvegarde pendant incident, restauration des UUID et historique.
## Reprise après interruption · J06

Avec **F2 → Vérifier et récupérer une partie**, le jeu vérifie la signature de chaque monde disponible et la structure des brouillons associés. Il affiche les versions utilisables, les emplacements illisibles, le jour, l’heure, les crédits et le stock de cristaux. Sélectionner **Exporter** pour obtenir un fichier ou **Copier** pour choisir un emplacement manuel. Une vérification n’écrit ni dans la partie ni dans les emplacements manuels.

Les deux dernières versions distinctes confirmées par le moteur sont copiées dans une seule transaction IndexedDB qui demande une durabilité stricte. La copie de secours est indépendante de la rotation des emplacements locaux. Elle ne s’exécute pas à chaque mouvement de la caméra. Une suppression des données du site peut effacer les deux réserves et la clé. Un profil privé, une limite de stockage ou un navigateur incompatible peuvent les rendre indisponibles. Conserver un export séparé.

Pour reproduire dans `web`, lancer `npm run build:static`, puis `python -B crash_smoke.py` sous Linux. Le [test de coupure](../../web/crash_smoke.py) ferme brutalement le seul processus principal du navigateur jetable à quatre instants pendant une intervention de Myr et Éclat. Il relance le profil, recherche la version vérifiée la plus récente, puis transfère l’export dans une autre instance de Chromium avec une autre origine et sa propre clé. Le monde complet est comparé après import.

| Arrêt observé | Heure restaurée | Cristaux | État comparé |
|---|---:|---:|---|
| Avant l’écriture automatique | 18 h | 3 | Avant l’intervention |
| Après l’appel au stockage local | 18 h | 3 | Avant l’intervention |
| Au cours de la transaction de secours | 18 h | 3 | Avant l’intervention |
| Après confirmation de la transaction, emplacement automatique rendu illisible | 19 h | 2 | Après l’intervention |

Ces heures décrivent un passage du banc. Le stockage local peut valider sa propre écriture plus tôt. Dans ce cas, le test accepte aussi le nouvel état complet avant la fin de la transaction de secours. Le [contrôle visuel](../../web/recovery_smoke.py) suit le menu F2 en présence de deux emplacements locaux illisibles. Un arrêt brutal d’un processus ne vérifie pas la perte d’alimentation d’un appareil physique.

## 0.19 · Les voiles du grimoire

Ouvrir **Grimoire → Packs** dans une partie. La grille du haut masque des thèmes. La liste du bas active ou désactive chaque extension séparément. La collection indique combien de fiches et de dossiers restent visibles. Le menu principal présente uniquement le catalogue permanent. Les options de la partie se retrouvent en la chargeant.

| Filtre | Packs suspendus |
| --- | --- |
| Thèmes adultes | DLC02 et DLC07 |
| Violence graphique | DLC01 |
| Horreur corporelle | DLC03 |
| Horreur extrême | DLC04 |
| Chibi | DLC08 |
| Hommages originaux | DLC11 |

Une extension activée peut rester masquée. La rétablir ne réactive jamais une extension désactivée pendant ce temps. Les [règles](../../prototype/packs.py) fournissent les métadonnées au client et calculent les autorisations du monde. Le champ facultatif `content_filters` conserve une liste triée, unique et validée. Quand cette liste est vide, le format historique reste identique. Le serveur calcule `active_packs` pour chaque réponse. La partie signée conserve `enabled_packs`, les génomes, les notes et les historiques complets.

Le voile suspend la sélection au cercle, les portraits, les dialogues, les croisements, l’évolution et la restauration des échos concernés. Le signet bascule sur une fiche visible du même rendement si possible. Un spécimen déjà présent continue sa vie. Sa cellule reste occupée et le panneau neutre donne accès aux soins et au reconfinement. Une réservation au sas ou un sceau dans la crypte peuvent attendre une réactivation. Le journal reprend son texte après la levée du voile.

Ce réglage de présentation par partie ne protège pas le contenu d’un fichier de sauvegarde contre la lecture. Les filtres concernent le catalogue de créatures et les actions associées. Les matériaux génériques, les intitulés des thèmes, les ressources et les incidents de la demeure de base restent communs à toutes les parties. Voir les [preuves de contrôle](QA_MATRIX.md).

## Transferts de salle · 0.19

**F2 → Exporter** inclut la position sur les passerelles, les gestes choisis à la Confluence et la piste du Panier des lucioles. La caisse posée et ses lots font partie du monde signé. La vue doit se trouver dans la salle ou sur sa moitié de pont. Chaque geste doit correspondre à un choix admis et les participants doivent être disponibles.

Le [test HTTP](../../web/rooms_smoke.py) passe du premier profil à un second en 390 × 844 sur le même serveur. Il retrouve la caisse, la déballe, suit l’indice du Panier et complète le geste manquant du duo, sur trois fichiers indépendants. Une autre installation HTTP munie d’une clé différente refuse ces fichiers. Dans l’édition autonome, le [test des trois transferts](../../web/rooms_static_smoke.py) importe chaque fichier dans une autre origine et un autre profil. Il compare le monde entier et la position ou les gestes après chargement. Les deux éditions ont des formats distincts.

## Masquer une fiche et changer de sélection

Les [douze sélections](../CONTENT_PACKS.md) écrivent la liste habituelle des packs activés. Le jeu retrouve la sélection à partir des identifiants. Le champ facultatif `masked_families` est une liste triée, sans doublon, d’identifiants présents dans le catalogue complet. La partie la conserve lorsque son pack est coupé. Une partie antérieure sans ce champ conserve toutes ses fiches.

La réservation d’un œuf, son échéance et l’avancement des instruments survivent à la suspension. Un œuf peut mûrir pendant celle-ci. Le nom de la famille disparaît des avis et il faut la rétablir pour éclore. On peut annuler une rosace suspendue et récupérer son dépôt. Les dossiers masqués restent soignables. Les signatures des sauvegardes protègent l’intégrité des données, qui restent lisibles.

Les [tests de simulation](../../prototype/test_collections.py) couvrent les combinaisons et les interruptions. Le [test du grimoire](../../web/test_folio.js) croise les sélections et les 64 combinaisons thématiques et contrôle les 358 cartes masquées. Les essais Chromium comprennent une cellule occupée, un passage à tous les packs avec les thèmes adultes bloqués, la reprise des soins et la restitution de l’identité et du génome.
