# Briqueur

Transforme un objet réel (photos) ou un modèle 3D en construction de briques compatibles LEGO®,
avec aperçu 3D, notice couche par couche et liste des pièces.

100 % dans le navigateur : aucun serveur, aucune IA payante, aucun coût d'hébergement.

## Lancer en local

```powershell
npm install
npm run dev
```

Puis ouvrir http://localhost:5173

## Comment ça marche

| Étape | Fichier | Principe |
|---|---|---|
| Photos → 3D | `src/silhouette.ts` | Sculpture par silhouettes : détourage du fond uni, intersection des silhouettes, couleurs projetées depuis les photos les mieux éclairées. Sens de rotation détecté automatiquement (cohérence des couleurs). |
| Modèle 3D → voxels | `src/meshVoxel.ts` | Import .glb/.gltf/.obj/.stl/.ply (scans Polycam, Scaniverse…), échantillonnage des triangles avec textures et couleurs. |
| Voxels | `src/voxel.ts` | Remplissage, évidement (paroi de 1 ou 2), recadrage, couleurs LEGO (CIELAB), nettoyage. |
| Pièces | `src/bricks.ts` | Découpage couche par couche en briques/plaques standard (1x1 à 2x8), joints croisés, réparation automatique des pièces non reliées. |
| Affichage | `src/render.ts`, `src/plan.ts` | Three.js aux vraies proportions (8 mm × 9,6 mm), notice avec plan vu de dessus. |

## Mettre en ligne gratuitement

```powershell
npm run build
```

Le dossier `dist/` est un site statique : il suffit de le déposer sur GitHub Pages, Cloudflare Pages
ou Netlify (offres gratuites).

## Mentions

LEGO® est une marque du groupe LEGO, qui ne parraine ni n'approuve ce projet.
Références de pièces et de couleurs : [Rebrickable](https://rebrickable.com).
