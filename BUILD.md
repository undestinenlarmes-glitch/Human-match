# HUMAN MATCH – compilation et publication

## État honnête des publicités

| Élément | État |
|---|---|
| Couche d'abstraction `Ads` (index.html) | Écrite et utilisée par le jeu (interstitielle, vidéo récompensée, bannière) |
| Récompense seulement si la vidéo est confirmée | Codé : la fonction renvoie `true` uniquement sur `adFinished` (CrazyGames) ou `onRewardedVideoAdReward` (AdMob) |
| Fournisseur CrazyGames (SDK v3) | Code écrit, **non testé** (le SDK ne tourne que dans l'environnement CrazyGames) |
| Fournisseur AdMob (Capacitor) | Code écrit, **non testé** (nécessite l'APK et le plugin installé) |
| Sans fournisseur actif (navigateur simple) | Aucune pub, boutons « vidéo » masqués, aucune simulation |
| Consentement RGPD de Google (UMP) | **Non intégré** |
| Achats intégrés | **Non implémentés** (volontairement) |

## 1. Tests et build Web / CrazyGames

```bash
npm test                      # 20 groupes de tests du moteur
npm run build:crazygames      # -> dist/crazygames/index.html
npm run build:web             # -> dist/web/index.html (sans pub)
```

CrazyGames : zippez le contenu de `dist/crazygames/`, soumettez-le sur leur portail développeur
et testez avec leur outil de QA (les pubs n'apparaissent que sur leur plateforme).
Vérifiez leurs règles de soumission actuelles avant d'envoyer.

## 2. Android (Capacitor)

Prérequis sur votre ordinateur : Node.js, Android Studio (SDK Android + JDK intégré).

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor-community/admob
# 1) changez appId dans capacitor.config.json (ex. com.votrenom.humanmatch) AVANT la suite
npx cap add android
npm run build:android         # copie www/ + cap sync (AdMob en mode TEST)
npx cap open android
```

### Configuration AdMob obligatoire dans le projet Android

Dans `android/app/src/main/AndroidManifest.xml`, dans `<application>` :

```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-3940256099942544~3347511713"/>   <!-- ID d'application de TEST Google -->
```

Sans cette balise l'application plante au démarrage. Vérifiez aussi la documentation actuelle de
`@capacitor-community/admob` (noms des événements, version minimale de Capacitor) car j'ai écrit
le code de l'adaptateur sans pouvoir l'exécuter ici.

### Identifiants de test (déjà dans index.html, `CONFIG.ADMOB.test`)

- Application : `ca-app-pub-3940256099942544~3347511713`
- Bannière : `ca-app-pub-3940256099942544/6300978111`
- Interstitielle : `ca-app-pub-3940256099942544/1033173712`
- Vidéo récompensée : `ca-app-pub-3940256099942544/5224354917`

Ne cliquez jamais sur de vraies publicités avec votre compte AdMob (risque de suspension) : utilisez les identifiants de test.

### Passage en production
1. Créez l'application et 3 blocs d'annonces dans AdMob.
2. Remplissez `CONFIG.ADMOB.prod` dans index.html et l'ID d'application dans AndroidManifest.xml.
3. `npm run build:android:release` (refuse de compiler si les ID sont encore des « XXXX »).
4. Dans Android Studio : *Build › Generate Signed Bundle / APK › Android App Bundle (.aab)*, avec une clé de signature que vous conservez précieusement.

## 3. Fichiers à préparer pour Google Play

- Fichier `.aab` signé
- Icône 512×512 px, image de présentation 1024×500 px, captures d'écran téléphone (non fournis)
- Titre, description courte et longue
- URL de la politique de confidentialité : hébergez `privacy.html` (GitHub Pages, par exemple) et mettez l'URL dans `CONFIG.PRIVACY_URL` (index.html), après avoir complété les champs jaunes
- Formulaire « Sécurité des données » (déclarer : identifiant publicitaire utilisé par AdMob)
- Déclaration « Contient des annonces », classification du contenu (IARC), public cible
- **Public cible** : si vous cochez « enfants », les règles Familles de Google Play s'appliquent et la configuration des pubs est beaucoup plus stricte. Choisir 13+ / grand public simplifie les choses.

## 4. Coûts à prévoir (à vérifier sur les sites officiels)

- Compte développeur Google Play : paiement unique (25 USD à ma connaissance)
- AdMob, Capacitor, Android Studio : gratuits
- CrazyGames : pas de frais d'entrée à ma connaissance, partage des revenus publicitaires selon leurs conditions
- Hébergement de privacy.html : gratuit possible (GitHub Pages)
- Les nouveaux comptes Google Play personnels peuvent devoir mener un test fermé avec un nombre minimum de testeurs avant la production : vérifiez la règle en vigueur.

## 5. Ce qui reste à faire

1. Installer les outils sur votre PC et compiler l'APK (je ne peux pas le faire ici : pas d'accès réseau pour installer les paquets).
2. Tester les pubs de test AdMob sur un vrai téléphone, puis le SDK CrazyGames dans leur outil de QA.
3. Intégrer le formulaire de consentement Google (UMP) si vous publiez dans l'EEE/Royaume-Uni.
4. Bouton Retour d'Android : nécessite le plugin `@capacitor/app` (non intégré).
5. Icônes, captures, textes de fiche, politique de confidentialité complétée.
6. Test sur plusieurs téléphones (taille d'écran, performances).
