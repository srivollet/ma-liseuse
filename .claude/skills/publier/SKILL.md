---
name: publier
description: Met en ligne la liseuse sur GitHub Pages (vérifie, incrémente la version du cache, commit et push sur main).
disable-model-invocation: true
---

Mise en ligne de la liseuse. GitHub Pages sert la branche `main` à la racine : un push sur `main` publie l'appli (environ 1 minute).

1. Lance la skill `verifier`. S'il y a une erreur bloquante (JSON invalide, erreur de syntaxe JS, fichier de `SHELL` manquant), arrête-toi et explique.
2. Si des fichiers de l'appli ont changé (`index.html`, `google.js`, `config.js`, `sw.js`, `*.json`, `manifest.webmanifest`, `icons/`) et que `V` dans `sw.js` n'a pas déjà été incrémenté dans ces changements, incrémente-le (`liseuse-vN` → `liseuse-vN+1`).
3. Montre `git status` et un résumé du diff, puis propose un message de commit en français, court, à l'impératif. Ne commite jamais `.claude/settings.local.json`, `.DS_Store` ni de fichier de données perso.
4. Après accord, commit puis `git push origin main`.
5. Rappelle l'adresse : https://srivollet.github.io/ma-liseuse/ ; sur iPhone, la nouvelle version est prise à l'ouverture suivante de l'appli.
