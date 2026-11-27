// Catalogue des pièces utilisées par les modèles.
// Géométrie 3D : bibliothèque LDraw (CC BY 4.0), empaquetée dans public/ldraw/parts.
// w = largeur (axe x) et d = profondeur (axe z) en tenons, h = hauteur en plaques (1 brique = 3 plaques).
// origin : 'top' = origine LDraw sur le dessus de la pièce, 'bottom' = sous la pièce.
// Pentes : sans rotation, la partie inclinée regarde vers l'avant (-z) ; rot 1 → -x, rot 2 → +z, rot 3 → +x.
// dz : décalage de l'origine LDraw par rapport au centre de l'empreinte (unités LDraw, pièce non tournée).
// decor : la pièce déborde de son empreinte (feuilles, roues…) : pas de contrôle de collision.

export type PartCategory = 'brique' | 'plaque' | 'tuile' | 'pente' | 'rond' | 'déco' | 'roue' | 'spécial';

export interface PartDef {
  id: string;
  name: string;
  cat: PartCategory;
  w: number; d: number; h: number;
  origin: 'top' | 'bottom';
  dz?: number;
  decor?: boolean;
  /** pas de tenons sur le dessus */
  smooth?: boolean;
  /** seules les N rangées arrière portent des tenons (pentes : la partie inclinée n'en a pas) */
  studRows?: number;
  /** seules les N rangées arrière s'emboîtent par-dessous (pentes inversées) */
  bottomRows?: number;
}

const P = (id: string, name: string, cat: PartCategory, w: number, d: number, h: number, extra: Partial<PartDef> = {}): PartDef =>
  ({ id, name, cat, w, d, h, origin: 'top', ...extra });

const LIST: PartDef[] = [
  // Briques
  P('3005', 'Brique 1×1', 'brique', 1, 1, 3),
  P('3004', 'Brique 1×2', 'brique', 2, 1, 3),
  P('3622', 'Brique 1×3', 'brique', 3, 1, 3),
  P('3010', 'Brique 1×4', 'brique', 4, 1, 3),
  P('3009', 'Brique 1×6', 'brique', 6, 1, 3),
  P('3008', 'Brique 1×8', 'brique', 8, 1, 3),
  P('3003', 'Brique 2×2', 'brique', 2, 2, 3),
  P('3002', 'Brique 2×3', 'brique', 3, 2, 3),
  P('3001', 'Brique 2×4', 'brique', 4, 2, 3),
  P('4070', 'Brique 1×1 phare', 'brique', 1, 1, 3),
  // Plaques
  P('3024', 'Plaque 1×1', 'plaque', 1, 1, 1),
  P('3023b', 'Plaque 1×2', 'plaque', 2, 1, 1),
  P('3710', 'Plaque 1×4', 'plaque', 4, 1, 1),
  P('3666', 'Plaque 1×6', 'plaque', 6, 1, 1),
  P('3460', 'Plaque 1×8', 'plaque', 8, 1, 1),
  P('3022', 'Plaque 2×2', 'plaque', 2, 2, 1),
  P('3021', 'Plaque 2×3', 'plaque', 3, 2, 1),
  P('3020', 'Plaque 2×4', 'plaque', 4, 2, 1),
  P('3795', 'Plaque 2×6', 'plaque', 6, 2, 1),
  P('3034', 'Plaque 2×8', 'plaque', 8, 2, 1),
  P('3031', 'Plaque 4×4', 'plaque', 4, 4, 1),
  P('3032', 'Plaque 4×6', 'plaque', 6, 4, 1),
  P('3035', 'Plaque 4×8', 'plaque', 8, 4, 1),
  P('3958', 'Plaque 6×6', 'plaque', 6, 6, 1),
  P('3036', 'Plaque 6×8', 'plaque', 8, 6, 1),
  P('3794b', 'Plaque 1×2 à 1 tenon central', 'plaque', 2, 1, 1),
  P('87580', 'Plaque 2×2 à 1 tenon central', 'plaque', 2, 2, 1),
  // Tuiles (dessus lisse)
  P('3070b', 'Tuile 1×1', 'tuile', 1, 1, 1, { smooth: true }),
  P('3069b', 'Tuile 1×2', 'tuile', 2, 1, 1, { smooth: true }),
  P('63864', 'Tuile 1×3', 'tuile', 3, 1, 1, { smooth: true }),
  P('2431', 'Tuile 1×4', 'tuile', 4, 1, 1, { smooth: true }),
  P('3068b', 'Tuile 2×2', 'tuile', 2, 2, 1, { smooth: true }),
  P('2412b', 'Tuile grille 1×2', 'tuile', 2, 1, 1, { smooth: true }),
  P('98138', 'Tuile ronde 1×1', 'tuile', 1, 1, 1, { smooth: true }),
  // Pentes
  P('3040b', 'Pente 45° 2×1', 'pente', 1, 2, 3, { dz: 10, studRows: 1 }),
  P('3039', 'Pente 45° 2×2', 'pente', 2, 2, 3, { dz: 10, studRows: 1 }),
  P('3038', 'Pente 45° 2×3', 'pente', 3, 2, 3, { dz: 10, studRows: 1 }),
  P('3037', 'Pente 45° 2×4', 'pente', 4, 2, 3, { dz: 10, studRows: 1 }),
  P('3665a', 'Pente inversée 45° 2×1', 'pente', 1, 2, 3, { dz: 10, bottomRows: 1 }),
  P('3043', 'Faîtière 45° 2×2', 'pente', 2, 2, 3, { smooth: true }),
  P('3044b', 'Faîtière 45° 1×2', 'pente', 1, 2, 3, { smooth: true }),
  P('54200', 'Pente 30° 1×1', 'pente', 1, 1, 2, { origin: 'bottom', smooth: true }),
  P('85984', 'Pente 30° 1×2', 'pente', 2, 1, 2, { origin: 'bottom', smooth: true }),
  P('15068', 'Pente courbe 2×2', 'pente', 2, 2, 2, { origin: 'bottom', smooth: true }),
  P('11477', 'Pente courbe 2×1', 'pente', 1, 2, 2, { origin: 'bottom', smooth: true }),
  P('50950', 'Pente courbe 3×1', 'pente', 1, 3, 3, { smooth: true }),
  P('6091', 'Brique 2×1 dessus arrondi', 'pente', 1, 2, 4, { dz: 10, smooth: true }),
  // Pièces rondes
  P('6141', 'Plaque ronde 1×1', 'rond', 1, 1, 1),
  P('4032a', 'Plaque ronde 2×2', 'rond', 2, 2, 1),
  P('3062b', 'Brique ronde 1×1', 'rond', 1, 1, 3),
  P('3941', 'Brique ronde 2×2', 'rond', 2, 2, 3),
  P('30367a', 'Brique ronde 2×2 dôme', 'rond', 2, 2, 3),
  P('4589', 'Cône 1×1', 'rond', 1, 1, 3),
  // Décoration et plantes
  P('2423', 'Feuillage 4×3', 'déco', 1, 1, 1, { decor: true }),
  P('32607', 'Plaque ronde 1×1 à 3 feuilles', 'déco', 1, 1, 1, { decor: true }),
  P('33291', 'Plaque ronde 1×1 à pétales', 'déco', 1, 1, 1),
  P('24866', 'Plaque 1×1 fleur à 5 pétales', 'déco', 1, 1, 1),
  // les fleurs 2×2 se plantent par leur tige dans le tenon creux d'une brique ronde
  P('4727', 'Fleur 2×2 (feuilles)', 'déco', 2, 2, 1, { decor: true }),
  P('98262', 'Fleur 2×2', 'déco', 2, 2, 1, { decor: true }),
  // Véhicules
  P('4600', 'Plaque 2×2 porte-roues', 'roue', 2, 2, 1, { decor: true }),
  P('4624', 'Jante 8 mm', 'roue', 1, 1, 1, { decor: true }),
  P('3641', 'Pneu 14 mm', 'roue', 1, 1, 1, { decor: true }),
  P('3829c01', 'Volant', 'spécial', 2, 1, 1, { decor: true }),
  // Construction
  P('3659', 'Arche 1×4', 'spécial', 4, 1, 3),
  P('60592', 'Fenêtre 1×2×2', 'spécial', 2, 1, 6),
  P('60601', 'Vitre 1×2×2', 'spécial', 2, 1, 6, { decor: true }),
];

export const PARTS = new Map(LIST.map((p) => [p.id, p]));
export const part = (id: string): PartDef => {
  const p = PARTS.get(id);
  if (!p) throw new Error(`Pièce inconnue : ${id}`);
  return p;
};
