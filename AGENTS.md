# Workflow de publication et maîtrise des constructions

Lire `docs/deployment-workflow.md` avant toute publication, modification de pipeline ou déploiement Vercel. Ces règles concernent tous les assistants travaillant dans ce dépôt.

- Les articles quotidiens sont des données du CMS : aucun commit, push ou build pour publier ou corriger un contenu.
- Pour une évolution du code : préparer et tester le lot complet localement, puis un seul commit et une seule mise à jour de branche pour ce lot. Aucun push par étape ou fichier.
- Aucun script de publication, synchronisation Drive ou retouche datée dans build/install/postinstall. `npm run build` compile seulement le site.
- Aucun déploiement manuel/API après chaque push. Un seul canal par livraison : Git automatique OU une publication API explicite, jamais les deux pour le même lot/environnement.
- Aucun déclencheur ponctuel ajouté puis retiré dans le code ou le cron. Utiliser le CMS existant, sans reconstruire le site.
- Après un échec, lire les logs, corriger et tester la cause avant toute nouvelle tentative. Aucun retry aveugle, aucun contournement par un nouveau commit.
- Maintenir le cache. Ne pas utiliser `force` ou désactiver le cache sans cause établie.
- Conserver la publication des contenus finaux validés à 23 h, fuseau `Europe/Paris`, ainsi que les identifiants, URL, images, validations et fonctions utiles du CMS.
- Tracer pour chaque livraison : assistant/session, commit, branche, tests, canal Git/API, identifiant du déploiement et résultat. Ne pas déduire l'auteur d'un nom de branche ou d'un compte partagé.

# Règle permanente SHM — prérequis obligatoire à toute intervention

Décision de Serge Hapita du 7 décembre 2026. Référence : [règle d’intervention nº 112](https://github.com/cnkoma-web/sergehapitaministries-site/issues/112).

Cette règle s’applique à toute discussion, tout agent IA ou tout intervenant, quel que soit le chantier. Les instructions propres à un chantier ne peuvent pas y déroger.

## 1. Avant toute modification

- Lire la présente règle permanente, identifier les instructions locales et les décisions déjà validées.
- Identifier le SHA du déploiement réellement servi par `sergehapitaministries.org` et le SHA de `main`, ainsi que les branches ou correctifs déjà déployés mais non intégrés.
- Comparer les versions et inventorier les acquis des autres chantiers. Ne jamais supposer que `main` contient la totalité de la production.
- Vérifier le fonctionnement initial des fonctions critiques, notamment le CMS, la publication éditoriale, les routes `/api/cron/ready` et `/api/editorial/execute`, la programmation de 23 h Paris J+1, les droits, les contenus et les URL. Les contrôles doivent être non destructifs.
- Présenter le constat, les divergences, le périmètre, la base de travail et les risques. Si un écart ou une régression existe, arrêter les écritures et demander l’arbitrage de Serge avant de poursuivre. Ne pas écraser une branche ou revenir en arrière de sa propre initiative.

## 2. Pendant l’intervention

- Limiter les modifications à la mission confiée. Préserver les fonctionnalités, les données, les permissions, les configurations, les identifiants, les URL et les correctifs des autres chantiers.
- Réconcilier la base de travail avec tous les acquis validés avant d’ajouter la nouvelle fonctionnalité. Aucun remplacement global, réinitialisation ou restauration aveugle.
- Documenter les fichiers modifiés et les dépendances concernées.

## 3. Avant toute livraison

- Fournir le diff exact et les résultats des tests de la nouvelle fonctionnalité et de non-régression des fonctions existantes.
- Vérifier notamment que les routes éditoriales et la programmation sont conservées dans la version candidate. Ne jamais déclencher une publication réelle pour un simple test.
- Aucun push susceptible de déclencher un build, aucune fusion, preview, compilation distante, mise en production ou rollback sans autorisation explicite de Serge. Regrouper les travaux autorisés en un seul build.
- Si une preuve manque, ne pas annoncer une validation et ne pas livrer.

## 4. Après livraison autorisée

- Vérifier le SHA réellement en production, les fonctions critiques et la nouvelle fonctionnalité. Signaler toute régression, conserver les preuves et proposer une restauration ciblée préservant les acquis.
- La validation finale appartient à Serge. Aucun nouveau chantier avant la résolution d’une régression bloquante.

## 5. Mise en application

Cette règle est une condition d’entrée, pas une recommandation. Chaque intervenant doit rendre compte du contrôle préalable.

Installer les fichiers d’instructions sur la branche de référence lors d’un envoi autorisé et mettre en place, après validation de Serge, les protections de fusion et de déploiement ainsi que les contrôles de non-régression bloquants. Un fichier d’instructions seul n’est pas une garantie technique. Ne pas présenter ces protections comme actives avant vérification.

## Incident du 7 décembre 2026

Le déploiement du 4 décembre à 12 h 51 (`bfee34e`, PR #111) et le précédent (`778c6bf`) renvoient 404 sur le contrôleur éditorial. Le déploiement du 1er novembre (`783c5b8`) renvoie 401 sans autorisation, ce qui confirme une différence de comportement.

La comparaison entre `bfee34e` et `778c6bf` ne montre aucune modification directe de la route : la responsabilité exacte et l’origine de la divergence restent à établir. Les quatre textes et JPEG du 7 décembre sont validés et disponibles.

Priorité : rétablir la publication sans perdre les acquis et soumettre le plan à Serge avant toute action de production.
