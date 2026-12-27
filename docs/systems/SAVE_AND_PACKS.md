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
