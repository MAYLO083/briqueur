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
| 1 photo → 3D (IA sur l'appareil, par défaut) | `src/onDevice.ts`, `src/photoColor.ts` | Deux IA open source exécutées dans le navigateur (WebGPU ou WASM) et hébergées avec l'appli dans `public/models/` : ISNet (détourage, AGPL-3.0) et Depth Anything V2 Small (relief, Apache-2.0). Volume reconstruit depuis le relief, arrière déduit par symétrie, couleurs projetées depuis la photo (seules les couleurs dominantes passent à l'arrière). Gratuit, illimité, la photo ne quitte pas l'appareil. |
| 1 photo → 3D (Hugging Face, option) | `src/ai3d.ts`, `src/photoColor.ts` | IA open source gratuites hébergées sur Hugging Face (TRELLIS, TRELLIS 2, TripoSG, Hunyuan3D 2), essayées dans l'ordre. Si l'IA ne renvoie que la forme, l'appli la colorie avec la photo. Quota gratuit limité sans compte : un jeton Hugging Face gratuit (Options avancées) en donne beaucoup plus. |
| Photos 360° → 3D | `src/silhouette.ts` | Sculpture par silhouettes : détourage du fond uni, intersection des silhouettes, couleurs projetées depuis les photos les mieux éclairées. Sens de rotation détecté automatiquement (cohérence des couleurs). |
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
