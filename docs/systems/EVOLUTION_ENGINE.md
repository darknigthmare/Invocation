# Évolution et généalogie
Distinguer croissance (échelle), maturation (capacités), mutation (traits), métamorphose (forme), hybridation (héritage), fusion (nouvel individu), division (descendants), régénération (état physique). Chaque événement possède un identifiant, cause, date, parents, traits avant/après et version de règles.
Une mutation est préparée hors état actif, validée par le résolveur anatomique, puis appliquée atomiquement. Vérifier habitat, locomotion, besoins, collision, modules et filtres. En cas d'échec conserver l'individu initial et produire un diagnostic. Les transformations de taille peuvent demander un transfert préalable.
Héritage : traits dominants, récessifs et incompatibles définis par données ; pas de mélange arbitraire. Les formes Chibi ne peuvent jamais recevoir de traits sexualisés. Les interactions romantiques sont indépendantes de la reproduction et réservées aux adultes consentants.
Bestiaire : arbre de filiation, comparaison, historique des mutations, recettes et conditions. Aucun changement de seed rétroactif.
Tests : filiation sans cycle, mutation annulée, fusion avec sauvegarde, division, mort et réanimation, changement de rig, désactivation pack.

## Journal des transmissions · 0.17.0

À la naissance d’un hybride, le jeu conserve le cycle et la correspondance de chaque trait anatomique avec les deux parents. Dans la lignée, un trait peut être propre à un seul donneur ou commun. Lorsque les valeurs sont identiques, le jeu affiche les deux parents. Il serait impossible de déduire du seul résultat lequel a fourni la valeur.

Les mutations portent l’âge du sujet, la valeur d’origine et la valeur obtenue. La fiche de naissance remonte ces changements en sens inverse. Muter un parent après la naissance ne réattribue aucun trait. Une ancienne partie dépourvue de registre garde sa filiation sans inventer l’origine de chaque trait. Les couronnes et mélanges d’invocation ne font pas partie des traits anatomiques transmis.

Les [essais de filiation](../../prototype/test_relief.py) couvrent les mutations et la reprise. Les [tests du serveur](../../web/test_server.py) croisent deux parents du Creuset puis deux parents des Marées et vérifient les deux lignées après un transfert autonome.

## Les huit morphologies · J03 et J12 · 0.19

Lancer `python -B tools/lineages.py`. Le [banc des lignées](../../tools/lineages.py) passe par les 358 archétypes. Il alloue des identifiants reproductibles dans le test. La partie ordinaire garde ses identifiants aléatoires. Chaque morphologie fournit 16 lignées de huit fondateurs. Les compagnons de poche forment des lignées séparées. Après quatre naissances, puis deux, puis une, le monde complet passe par l’import autonome. Chaque naissance est rejouée avec les donneurs intervertis. Un des donneurs dont le trait correspond est ensuite modifié.

| Morphologie | Archétypes | Premier seul | Second seul | Les deux |
| --- | ---: | ---: | ---: | ---: |
| Amorphe | 63 | 133 | 113 | 314 |
| Arachnide | 19 | 128 | 125 | 307 |
| Objet articulé | 47 | 144 | 161 | 255 |
| Bipède | 117 | 128 | 128 | 304 |
| Flottant | 72 | 133 | 144 | 283 |
| Ailé | 11 | 157 | 151 | 364 |
| Quadrupède | 11 | 93 | 82 | 385 |
| Serpentiforme | 18 | 125 | 128 | 307 |
| **Total** | **358** | **1 041** | **1 032** | **2 519** |

La mesure comprend 896 hybrides, 896 mutations après naissance et 384 reprises de lignées. Les ailes ajoutent un sixième caractère aux cinq communs. Les 4 592 caractères transmis se retrouvent à l’identique après inversion des donneurs et reprise. Les colonnes suivent l’ordre des identifiants. Les caractères fixes, comme les huit pattes des arachnides, expliquent en partie la fréquence des traits partagés (54,86 %). Le rapport décrit cet échantillon de l’hybridation ordinaire.
