# Ma liseuse — PWA

Appli web installable (iPhone) qui affiche les fiches de lecture (une par numéro ou édition, plusieurs sources) et une base de films, rangées dans Google Drive, avec les favoris et les notes de films dans une Google Sheet. Hébergée sur GitHub Pages (`main`, racine), sans build ni dépendances : HTML/JS/CSS vanilla.

La même liseuse existe aussi comme Artifact sur claude.ai. Cette version PWA réutilise le même `index.html` : `google.js` remplace les connecteurs de Claude.

## Fichiers

- `index.html` : toute l'appli (CSS, vues, parsing des fiches, favoris, cinéma), environ 1200 lignes. Script principal à partir de la ligne ~317.
- `google.js` : OAuth Google (flux implicite, jeton dans le `#`, renouvellement silencieux) et pont `window.claude.use("mcp")` → `callTool(server, tool, input)` vers les API Sheets/Drive.
- `config.js` : `GOOGLE_CLIENT_ID` (public, pas un secret).
- `sw.js` : service worker, réseau d'abord pour les fichiers de l'appli, cache en secours ; les appels Google ne passent jamais par le cache.
- `issues.json`, `glossaire.json` : données statiques (liste de numéros, glossaire `{term, aliases?, def}`).
- `manifest.webmanifest`, `icons/` : installation PWA.
- `README.md` : présentation et guide de mise en place (GitHub Pages, Google Cloud, iPhone).

## Règles

- **Interface du pont** : `index.html` n'appelle Google qu'à travers `mcp.callTool("Google Sheets" | "Google Drive", tool, input)`, avec les mêmes noms et formes d'entrée/sortie que les connecteurs Claude (`get_values`, `append_values`, `update_values`, `update_spreadsheet`, `search_files`, `read_file_content`). Ne pas appeler `fetch` vers Google directement depuis `index.html` : ajouter plutôt un outil dans `google.js` pour garder l'appli compatible avec la version Artifact.
- **Pas de build, pas de dépendances npm**. Pas de framework. Tout doit marcher en ouvrant les fichiers servis statiquement.
- **Stockage local** : chaque accès à `localStorage`/`sessionStorage` est dans un `try/catch`. Les clés sont préfixées `liseuse-` et versionnées (`-v1`) ; changer de format = nouvelle version de clé.
- **Fiches hors ligne** : IndexedDB `liseuse`, table `fiches` (`id, m, t`) ; `localStorage` ne sert que de secours. Les modifications non envoyées (favoris, films, suivi) restent en file d'attente locale.
- **Sécurité** : CSP posée par `google.js` (`lockPage`) : ni script intégré ajouté après coup, ni `onclick=`. Texte libre écrit dans la Sheet : passer par `txt()`. Aucun prénom ni donnée perso dans le code.
- **Service worker** : si un fichier est ajouté ou renommé, l'ajouter à `SHELL` dans `sw.js` et incrémenter `V` (`liseuse-vN`).
- **Données perso** : aucun contenu des abonnements dans le dépôt (il est public). Les identifiants `SHEET_ID` et `FICHES_FOLDER` dans `index.html` peuvent y rester.
- **Droits Google** : `spreadsheets` (lecture/écriture) et `drive.readonly` ; un jeton plus large est refusé et révoqué. Ne jamais élargir les scopes sans le demander.
- Textes de l'interface, commentaires et docs en **français**, tutoiement.
- Cible principale : Safari iOS en mode standalone (écran d'accueil). Tester aussi à 375 px de large.

## Filtre de source

- `S.src` (Numéros, Thèmes, Favoris). Mobile : bouton ☰ en haut à gauche (`openNav`/`closeNav`, panneau `#navsheet`) et pastille « Source : … » en tête des Numéros ; ordinateur (≥ 860 px) : panneau de gauche `.srcpanel` sur la page Numéros. Même liste partout : `srcList()`. Choisir une source depuis une page sans filtre ramène aux Numéros.

## Profil

- Onglet `#profil` (à la place de « Suivi » dans la barre ; `#suivi` reste accessible depuis la page Profil et allume l'onglet Profil). Avatar : photo du compte Google (`photoLink` de Drive `about`, lue par `google.js`, clé `liseuse-google-photo-v1`, exposée par `liseuseGoogle.user()` + évènement `liseuse-user`), sinon l'initiale, sinon une silhouette. CSP : `img-src` autorise `lh3` à `lh6.googleusercontent.com` pour cette photo seulement.
- Contenu lu dans l'onglet `Profil` de la Sheet (A1:L80, cache `liseuse-profil-v1`, effacé à la déconnexion) : thèmes (A:B), groupes de mots-clés (D:F), rubriques (H:I), réglages (sous « Réglages »), et « Profil lecteur » en K, une ligne par trait, avec en L facultatif la rubrique de la page (Centres d'intérêt, Habitudes de lecture, Profil psychologique, Convictions politiques ou toute autre). Sans L, rubrique devinée ; une ligne « Big Five : trait 50 %, … » devient des barres. Données privées : jamais dans le dépôt.

## Vue Candidats

- Onglet `#candidats` (à la place de « Mots » dans la barre ; le glossaire reste à `#mots`) : fiches dont la source commence par « Présidentielle » (`isCand`), une par candidat, n°00 = vue d'ensemble. Ces fiches sont hors du fil, des filtres de source et des pastilles « pas lu ».
- Sources (`candSources`) : nombre d'articles lu dans la ligne `*Mis à jour le … à partir de N articles …*` de la fiche (sinon nombre de liens), liens cités regroupés par média. Badge coloré selon le rapport à la fiche la plus fournie (≥ 60 % vert, ≥ 30 % ambre, sinon rouge) ; bloc « Équilibre des sources » en bas de `#candidats`.
- Sous-onglet `#candidats-carte` (« Carte des idées », `viewCarte`/`drawCarte`) : calculé seulement à partir des fiches. La partie PROGRAMME est découpée en propositions (`**Thème**` puis liste, ou `**Thème** : texte`), rapprochées des idées de `IDEES` par mots-clés (regex sans accents, `p` = pour, `c` = contre ; les deux = nuancé). Recoupement entre deux candidats = idées à même position / idées où l'un des deux se prononce. La TIMELINE (`**date** : texte`, l'année se reporte) donne la grille Évolution. Pour une nouvelle idée commune : une ligne dans `IDEES`.
- Boussole (avis d'accord / pas d'accord par idée) : `liseuse-boussole-v1`, seulement sur l'appareil ; badges « nouveau » : `liseuse-carte-v1`. Jamais de consigne de vote : concordance avec les avis de l'utilisateur uniquement.

## Google Sheet

- Onglet `Favoris` (A:I, `sheetId` 2) : `key, src, num, date, title, theme, link, added, note`.
- Onglet `Suivi` (A:C) : `id, statut, modifie` (lu / alire, vide = retiré ; `masque` = ancien « Pas intéressé », ignoré ; `fiche:<clé>` + supprime = fiche cachée, le fichier reste dans Drive), créé par l'appli. Ids et dates écrits avec une apostrophe (sinon `58-1` devient une date) ; pour un même id, la date la plus récente gagne.
- Onglet `Index` : lu seulement (scores N:P ; A, F, N pour relier les titres Medium de la synthèse à leurs fiches).
- Synthèse « Challenge organisation » : Google Doc `CHAL_DOC` (`index.html`), relu à chaque ouverture de `#challenge`, dernière version gardée sous `liseuse-challenge-v1`. Son contenu est privé : jamais dans le dépôt.
- Onglet `Films` (A:R) : colonnes `CCOL` dans `index.html` ; l'appli n'écrit que O:Q (`answer`, `fav`, `avis`).

## Tester en local

```sh
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000/. La connexion Google ne marche que si `http://localhost:8000` est ajouté aux origines autorisées du client OAuth ; sinon on teste l'interface hors connexion (cache local).

Vérifications rapides : `/verifier`. Mise en ligne : `/publier`.
