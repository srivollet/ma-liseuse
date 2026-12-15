# Ma liseuse

Appli web installable (PWA) qui regroupe mes lectures (revues, lettres d'info) et une base de films, avec les fiches dans Google Drive et les favoris dans Google Sheets.

C'est la même liseuse que sur Claude : Numéros, Thèmes, Mots, Favoris, Cinéma et Suivi. Ici, elle lit ta Google Sheet et ton dossier Drive « Fiches » directement, avec ton compte Google. Elle s'installe sur l'écran d'accueil de l'iPhone et s'ouvre même hors ligne : les fiches déjà chargées restent disponibles.

La mise en place prend environ 20 minutes, une seule fois.

---

## Mise en place

### 1. Mettre l'appli en ligne avec GitHub Pages (environ 5 min)

1. Sur github.com, crée un dépôt **public** nommé `ma-liseuse`.
   Aucun contenu de tes abonnements n'est dans le dépôt : les fiches sont lues dans ton Drive après la connexion.
2. Clique sur **Add file → Upload files** et dépose **tout le contenu** de ce dossier : `index.html`, `google.js`, `config.js`, `sw.js`, `manifest.webmanifest`, `issues.json`, `glossaire.json` et le dossier `icons/`.
3. Va dans **Settings → Pages**. Choisis **Source : Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`. Enregistre.
4. Au bout d'une minute environ, ton adresse s'affiche : `https://TON-PSEUDO.github.io/ma-liseuse/`. Note-la.

### 2. Créer l'accès Google (environ 10 min)

Sur console.cloud.google.com :

1. **Crée un projet** nommé « Ma liseuse ».
2. Va dans **API et services → Bibliothèque** et active **Google Sheets API** puis **Google Drive API**.
3. Va dans **Google Auth Platform**, aussi appelé « Écran de consentement OAuth » :
   - Type **Externe**. Nom de l'appli : « Ma liseuse ». Mets ton e-mail aux deux endroits demandés.
   - Dans **Audience**, laisse l'appli en mode **Test** et ajoute ton adresse Gmail dans **Utilisateurs test**. Ajoute aussi l'adresse de chaque personne qui doit s'en servir.
4. Va dans **Clients → Créer un client** :
   - Type : **Application Web**.
   - **Origines JavaScript autorisées** : `https://TON-PSEUDO.github.io`
   - **URI de redirection autorisés** : `https://TON-PSEUDO.github.io/ma-liseuse/`. Mets l'adresse exacte, avec le `/` final.
5. Copie l'**ID client**, qui se termine par `.apps.googleusercontent.com`.

### 3. Brancher l'ID client (1 min)

Sur GitHub, ouvre `config.js` et clique sur le crayon. Remplace `COLLE-ICI-TON-ID.apps.googleusercontent.com` par ton ID client, puis valide avec **Commit changes**.

### 4. Installer sur l'iPhone (1 min)

1. Ouvre ton adresse GitHub Pages dans **Safari**.
2. Touche **Connexion**, en haut à droite, puis **Se connecter à Google**. Google affiche « Cette appli n'a pas été validée » : c'est normal, puisque c'est ton appli personnelle en mode test. Touche **Continuer**, puis autorise l'accès.
3. Touche **Partager → Sur l'écran d'accueil**.

Lance ensuite l'appli depuis son icône et reconnecte-toi une fois à Google à l'intérieur : sur iPhone, l'appli installée ne partage pas sa connexion avec Safari.

---

## Bon à savoir

- **Connexion** : Google donne un accès valable une heure. L'appli le renouvelle toute seule à l'ouverture, ce qui provoque un court rechargement. Si ça ne marche pas, le menu en haut à droite propose « Se reconnecter à Google ».
- **Droits demandés** : lecture et écriture de tes Google Sheets (pour les favoris et les notes de films), lecture seule de ton Drive (pour les fiches). L'appli ne supprime rien dans Drive : « Supprimer » cache la fiche sur tous tes appareils, et l'onglet Suivi permet de la rétablir.
- **Menu en haut à droite** : ton prénom, « Tout resynchroniser » et la connexion Google. Pour te déconnecter, touche « Se déconnecter de Google » puis confirme.
- **Synchronisation** : le bouton ⟳ de l'en-tête, à gauche du menu, relit les fiches parues depuis 31 jours et celles qui ont changé ; « Tout resynchroniser » relit tout.
- **Lu / À lire** : enregistrés sur l'appareil et dans l'onglet « Suivi » de ta Google Sheet, comme les favoris et les films. Ce qui est fait hors ligne est envoyé à la connexion suivante.
- **Mise à jour de l'appli** : remplace les fichiers sur GitHub. L'iPhone prend la nouvelle version à l'ouverture suivante.
- **Les identifiants de ta Sheet et de ton dossier** sont visibles dans le code public. Ce n'est pas un problème : sans connexion à ton compte Google, personne ne peut lire leur contenu.
