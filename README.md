# Maquette de site pour un club de natation

Maquette d'un site de club de natation, écrite en HTML, CSS et JavaScript, sans framework et sans outil de construction. Le club, les textes, les dates, les tarifs et les personnes sont des exemples fictifs ; les photos sont remplacées par des emplacements neutres.

Codé avec l'IA.

## Ouvrir la maquette

Ouvrir `index.html` dans un navigateur : rien à installer.

Pour que les réglages de l'administration passent d'une page à l'autre dans tous les navigateurs, servir le dossier en local, par exemple :

```
python -m http.server 8080
```

puis ouvrir `http://localhost:8080`.

## Ce qu'elle montre

- Pensée d'abord pour le téléphone, puis pour l'ordinateur ; thème clair ou sombre selon le réglage du système.
- Accueil (bandeau, accès rapides, actualités, partenaires qui défilent, agenda), articles et catégories, calendrier (grille du mois, liste, filtres, export `.ics`), horaires filtrables par bassin, inscriptions et tarifs, contact, albums photo avec visionneuse.
- Espace compte simulé : connexion, création de compte, mot de passe oublié, profil, règlement de la cotisation. Les formulaires valident leurs champs mais n'envoient rien.
- Administration simulée (`admin.html`) : pages et menu, éditeurs de pages, articles, calendrier, photos, membres (fictifs, export CSV), messages automatiques, rôles, informations du site.

## Le « mode essai »

Rien n'est enregistré sur un serveur. Ce qu'on règle dans l'administration est gardé dans le stockage local du navigateur et s'applique aux pages de ce navigateur seulement. Un bandeau le rappelle et permet de tout remettre comme au départ.

## Fichiers

- `*.html` : une page par fichier ; le menu et le pied de page sont écrits dans chaque page.
- `style.css` : la feuille de style unique.
- `script.js` : menu, horaires, validation des formulaires, administration, visionneuse.
- `essai.js` : le mode essai (stockage local) et les contenus par défaut.
- `calendrier.js` : calendrier et fichiers `.ics`.
- `images/` : logo et emplacements neutres (SVG).
- `polices/` : Big Shoulders Display et Archivo, sous licence SIL Open Font License (voir `polices/OFL.txt`). Icônes Phosphor (licence MIT).
