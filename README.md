# Briqueur

Tape le nom d'un objet (« une fleur », « une voiture bleue », « une maison ») : Briqueur te propose un
modèle en briques compatibles LEGO®, avec la liste illustrée des pièces et une notice de montage
étape par étape, comme dans une boîte achetée en magasin.

Site : https://maylo083.github.io/briqueur/ (installable sur iPhone : Safari → Partager → Sur l'écran d'accueil).

## Lancer en local

```powershell
npm install
npm run dev
```

## Organisation

| Dossier / fichier | Rôle |
|---|---|
| `src/models/*.ts` | Les modèles, conçus pièce par pièce et découpés en étapes. |
| `src/models/voxel.ts` | Générateur des grands modèles : une forme décrite case par case est découpée en vraies briques et plaques (pièces existant dans la couleur, joints croisés d'une couche à l'autre, aucun îlot détaché). |
| `src/models/big.ts` | Grands modèles et modèles moyens générés : casque de moto géant sur son support, grand cœur 3D, citrouille, pomme. |
| `src/model.ts` | Pose des pièces sur la grille (tenons / plaques), vérification automatique, inventaire. |
| `src/parts.ts` | Catalogue des pièces (nom, empreinte, hauteur, origine LDraw). |
| `src/colors.ts` | Couleurs officielles (codes LDraw / Rebrickable) et mots de couleur de la recherche. |
| `src/ldraw.ts` | Chargement des pièces 3D réelles, vignettes des pièces et des modèles. |
| `src/viewer.ts` | Vue 3D de la notice : pièces qui se posent, caméra qui suit la construction. Pour les grands modèles, les pièces déjà posées sont dessinées en lots (une copie par référence et couleur) pour rester fluide sur téléphone. |
| `src/main.ts` | Accueil + recherche, fiche du modèle, notice. |
| `public/ldraw/` | Pièces 3D empaquetées (bibliothèque LDraw). |
| `tools/ldraw.mjs` | Outil : mesurer et empaqueter des pièces depuis la bibliothèque LDraw complète ; `bounds` régénère `src/data/bounds.ts` (vraie forme de chaque pièce). |
| `tools/validate.ts` | Outil : vérifie tous les modèles (chaque pièce existe vraiment dans sa couleur, aucune pièce qui se traverse — y compris les feuillages, fleurs et roues qui débordent de la grille, contrôlés d'après leur vraie forme 3D —, tout est emboîté — y compris la règle « pas de tenons sur la partie inclinée des pentes » —, un seul bloc, et chaque couleur proposée reste réalisable). Lancé automatiquement à chaque mise en ligne. |
| `tools/colors-of.ts` | Outil : `node tools/colors-of.ts 3001 3039` affiche les couleurs réellement produites de ces pièces (pratique pour concevoir un modèle). |
| `tools/availability.mjs` | Outil : extrait de la base publique Rebrickable les couleurs réellement produites pour chaque pièce → `src/data/availability.ts`. |
| `src/data/availability.ts` | Couleurs réelles de chaque pièce (généré). L'appli ne propose que ces couleurs. |

## Ajouter un modèle

1. Créer `src/models/<nom>.ts` en posant les pièces avec `at(pièce, couleur, x, y, z, rotation)`
   (x, z en tenons ; y en plaques, 1 brique = 3 plaques ; l'avant du modèle est du côté z = 0).
2. L'ajouter dans `src/models/index.ts`.
3. Vérifier : `node tools/validate.ts`.
4. Nouvelle pièce ? L'ajouter à `src/parts.ts`, régénérer les couleurs réelles (`RB_DIR=<csv Rebrickable> node tools/availability.mjs`) puis l'empaqueter
   (`LDRAW_DIR=<dossier ldraw> node tools/ldraw.mjs pack <référence>`, puis `… bounds`), bibliothèque sur https://library.ldraw.org.

## Mentions

LEGO® est une marque du groupe LEGO, qui ne parraine ni n'approuve ce projet.
Modèles 3D des pièces : bibliothèque LDraw, licence CC BY 4.0 (https://www.ldraw.org).
Références de pièces et de couleurs : Rebrickable.
