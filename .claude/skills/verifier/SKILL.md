---
name: verifier
description: Vérifie la liseuse avant mise en ligne (syntaxe JS, JSON valides, cohérence du service worker et du manifeste, config Google). À lancer après une modification ou avant /publier.
---

Lance ces vérifications depuis la racine du dépôt et fais un compte rendu court (OK / problème + fichier:ligne).

1. **JSON** : `python3 -m json.tool` sur `issues.json`, `glossaire.json`, `manifest.webmanifest`. Pour `glossaire.json`, vérifie aussi que chaque entrée a `term` et `def` (chaînes non vides) et qu'aucun `term` n'est en double (sans tenir compte de la casse).
2. **JS** : `node --check google.js sw.js config.js`. Pour `index.html`, extrais le contenu des balises `<script>` sans `src` dans un fichier du scratchpad puis `node --check` dessus. Si `node` n'est pas installé, dis-le et passe.
3. **Service worker** : chaque entrée de `SHELL` dans `sw.js` existe sur le disque ; chaque fichier servi par l'appli (scripts, JSON chargés par `fetch`, icônes du manifeste) est dans `SHELL` ou signalé. Si des fichiers de `SHELL` ont changé depuis le dernier commit (`git diff --stat HEAD`) sans que `V` ait été incrémenté, signale-le (ce n'est pas bloquant : le SW est réseau d'abord).
4. **Manifeste** : les icônes référencées existent.
5. **Config** : si `config.js` contient encore `COLLE-ICI`, préviens que la connexion Google ne marchera pas en ligne.
6. **Pont Google** : `grep` dans `index.html` d'appels `fetch(` vers `googleapis.com` : il ne doit y en avoir aucun (tout passe par `callTool`, voir CLAUDE.md).

Ne modifie rien sans demander : propose les corrections.
