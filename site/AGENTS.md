<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Prérequis SHM — règle d’intervention nº 112

Avant toute modification dans `site/`, lire et appliquer intégralement [le fichier d’instructions racine](../AGENTS.md). Cette règle est bloquante et prévaut comme condition d’entrée, tout en conservant les instructions Next.js ci-dessus.

Contrôles obligatoires avant écriture :

- identifier le SHA réellement en production, le SHA de `main` et les correctifs déployés hors de `main` ;
- préserver le CMS, la chaîne éditoriale complète, `/api/cron/ready`, `/api/editorial/execute` et la programmation de 23 h Paris J+1 ;
- réconcilier les acquis validés sans restauration globale ;
- ne déclencher aucune publication réelle pendant les tests ;
- ne faire aucun push, build, preview, PR, fusion, déploiement ou rollback sans l’autorisation explicite de Serge.

La référence permanente est l’[issue GitHub nº 112](https://github.com/cnkoma-web/sergehapitaministries-site/issues/112).
