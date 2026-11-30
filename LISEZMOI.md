# Ma liseuse : version appli iPhone (PWA)

C'est la même liseuse que sur Claude : Numéros, Thèmes, Mots, Favoris, Cinéma et Suivi. Ici, elle lit ta Google Sheet et ton dossier Drive « Fiches » directement, avec ton compte Google. Elle s'installe sur l'écran d'accueil de l'iPhone et s'ouvre même hors ligne : les fiches déjà chargées restent disponibles.

La mise en place prend environ 20 minutes, une seule fois.

---

## 1. Mettre l'appli en ligne avec GitHub Pages (environ 5 min)

1. Sur github.com, crée un dépôt **public** nommé `ma-liseuse`.
   Aucun contenu de tes abonnements n'est dans le dépôt : les fiches sont lues dans ton Drive après la connexion.
2. Clique sur **Add file → Upload files** et dépose **tout le contenu** de ce dossier : `index.html`, `google.js`, `config.js`, `sw.js`, `manifest.webmanifest`, `issues.json`, `glossaire.json` et le dossier `icons/`.
3. Va dans **Settings → Pages**. Choisis **Source : Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`. Enregistre.
4. Au bout d'une minute environ, ton adresse s'affiche : `https://TON-PSEUDO.github.io/ma-liseuse/`. Note-la.

## 2. Créer l'accès Google (environ 10 min)

Sur console.cloud.google.com :

1. **Crée un projet** nommé « Ma liseuse ».
2. Va dans **API et services → Bibliothèque** et active **Google Sheets API** puis **Google Drive API**.
3. Va dans **Google Auth Platform**, aussi appelé « Écran de consentement OAuth » :
   - Type **Externe**. Nom de l'appli : « Ma liseuse ». Mets ton e-mail aux deux endroits demandés.
   - Dans **Audience**, laisse l'appli en mode **Test** et ajoute ton adresse Gmail dans **Utilisateurs test**. Ajoute aussi celle de Huijun si elle doit s'en servir.
4. Va dans **Clients → Créer un client** :
   - Type : **Application Web**.
   - **Origines JavaScript autorisées** : `https://TON-PSEUDO.github.io`
   - **URI de redirection autorisés** : `https://TON-PSEUDO.github.io/ma-liseuse/`. Mets l'adresse exacte, avec le `/` final.
5. Copie l'**ID client**, qui se termine par `.apps.googleusercontent.com`.

## 3. Brancher l'ID client (1 min)

Sur GitHub, ouvre `config.js` et clique sur le crayon. Remplace `COLLE-ICI-TON-ID.apps.googleusercontent.com` par ton ID client, puis valide avec **Commit changes**.

## 4. Installer sur l'iPhone (1 min)

1. Ouvre ton adresse GitHub Pages dans **Safari**.
2. Touche **Connexion Google**, en haut à droite. Google affiche « Cette appli n'a pas été validée » : c'est normal, puisque c'est ton appli personnelle en mode test. Touche **Continuer**, puis autorise l'accès.
3. Touche **Partager → Sur l'écran d'accueil**.

Lance ensuite l'appli depuis son icône et reconnecte-toi une fois à Google à l'intérieur : sur iPhone, l'appli installée ne partage pas sa connexion avec Safari.

---

## Bon à savoir

- **Connexion** : Google donne un accès valable une heure. L'appli le renouvelle toute seule à l'ouverture, ce qui provoque un court rechargement. Si ça ne marche pas, le bouton passe à « Se reconnecter ».
- **Droits demandés** : lecture et écriture de tes Google Sheets (pour les favoris et les notes de films), accès à ton Drive (pour lire les fiches, et mettre une fiche à la corbeille quand tu touches « Supprimer »). L'appli ne supprime rien d'autre ; une fiche supprimée reste 30 jours dans la corbeille de Drive.
- **Déconnexion** : touche deux fois « Google ✓ ».
- **Lu / À lire** : ces statuts restent sur l'appareil, ils ne sont pas synchronisés avec la version Claude. Les favoris et les films, eux, sont partagés, car ils passent par la Google Sheet.
- **Mise à jour de l'appli** : remplace les fichiers sur GitHub. L'iPhone prend la nouvelle version à l'ouverture suivante.
- **Les identifiants de ta Sheet et de ton dossier** sont visibles dans le code public. Ce n'est pas un problème : sans connexion à ton compte Google, personne ne peut lire leur contenu.
