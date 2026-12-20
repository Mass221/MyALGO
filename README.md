# MyALGO

Interpréteur d'algorithmes en **pseudo-code français** (hors-ligne), conçu avec une base de code unique pour **PC (Tauri v2 / Rust)** et **Mobile (APK Android via Capacitor)**.

## Fonctionnalités

- **Éditeur CodeMirror 6** : coloration syntaxique dédiée, numéros de lignes, auto-complétion en français, points d'arrêt.
- **Console interactive** : `Ecrire()` / `Afficher()` et `Lire()` / `Saisir()` asynchrones (sans bloquer l'interface).
- **Débogueur pas à pas** : Exécuter (`F5`), Pause, Pas suivant (`F10`), Stop (`Shift+F5`), inspecteur de variables et pile d'appels en direct.
- **Interface adaptative** :
  - **PC** : 3 colonnes (Fichiers & Exemples | Éditeur + Console | Variables & Pile d'appels).
  - **Mobile** : onglets en bas (`Code`, `Console`, `Variables`, `Fichiers`) + barre de symboles rapides (`←`, `≤`, `≥`, `≠`, `Ecrire`, `Lire`, `Si`, `Pour`, `TantQue`, `Répéter`).
- **Gestionnaire de fichiers `.algo`** : sauvegarde locale, création, import/export et 7 exemples prêts à exécuter.
- **Hors-ligne (PWA)** : installable directement depuis le navigateur.

## Syntaxe supportée

- `Algorithme`, `Types` / `Enregistrement`, `Constantes`, `Variables`, `Début` … `Fin`
- Types : `Entier`, `Réel`, `Chaîne`, `Caractère`, `Booléen`, `Tableau[1..N] de Type`, `Tableau[1..N, 1..M] de Type`
- Affectation : `<-`, `←` ou `:=`
- Conditions : `Si ... Alors ... SinonSi ... Sinon ... FinSi`, `Selon ... Cas ... FinSelon`
- Boucles : `Pour i De a A b [Pas p] Faire ... FinPour`, `TantQue ... Faire ... FinTantQue`, `Répéter ... Jusqu'à ...`
- Sous-programmes : `Fonction` (avec récursivité) et `Procédure` (avec passage par référence `var`)
- Fonctions natives : `Abs`, `Racine`, `Arrondi`, `Ent`, `Puissance`, `Alea`, `Min`, `Max`, `Sin`, `Cos`, `Tan`, `Longueur`, `SousChaine`, `Majuscule`, `Minuscule`, `Concat`, `EnChaine`, `EnEntier`, `EnReel`, `EstNumerique`, `Ord`, `Chr`

## Commandes

```bash
npm run dev      # Lancer en mode développement (PC & Mobile responsive)
npm test         # Exécuter les tests unitaires Vitest
npm run build    # Compiler la version web (dist/)
```

### Compiler l'APK Android et les installateurs PC

Un workflow **GitHub Actions** est prêt dans `.github/workflows/build.yml` :
- Poussez le dossier sur GitHub et lancez l'onglet **Actions**.
- Il génère automatiquement :
  - **APK Android** (`MyALGO-android-apk`) — ~3–6 Mo.
  - **PC Linux & Windows** via **Tauri v2 (Rust)** — ~5–15 Mo.

#### En local (optionnel)
- **Tauri PC** : installer Rust (`rustup`) + `sudo apt install libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev`, puis `npm run tauri:build`.
- **Android APK** : installer le SDK Android (`ANDROID_HOME`), puis `npm run android:add` et `npm run android:sync`.
