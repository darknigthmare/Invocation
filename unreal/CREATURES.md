# Résidents de l’autel

Les trois archétypes CORE `INF-3`, `INF-4` et `SPE-1` conservent une sphère de collision dimensionnée devant l’autel. La graine détermine le nombre d’yeux et le facteur de taille via `FRandomStream`. La parité avec la génération Python reste à établir.

Le maillage enfant sans collision reçoit la [manifestation](MANIFESTATION.md). Avec la [banque de la Première garde](CONTROLE.md), il présente la pose statique correspondante à la hauteur du corps. En l’absence de modèle, il conserve la sphère de secours. Seul un transfert accepté interrompt l’effet. Les maillages squelettiques, la locomotion et le registre persistant des individus restent à produire.

En éditeur, vérifier la dépense et la création lors d’un succès. Un emplacement bloqué ou un stock insuffisant doit laisser l’inventaire intact. Vérifier la répétabilité des descripteurs pour une même graine et les collisions après mise à l’échelle. La compilation UE et la validation dans le moteur restent en attente.
