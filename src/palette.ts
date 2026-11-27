import { hexToRgb, rgbToLab, type Lab } from './color';

// Couleurs de briques actuelles. Les identifiants sont ceux de Rebrickable
// (https://rebrickable.com/colors/), ce qui permet d'exporter la liste des pièces.
// "common" = couleurs qu'on trouve facilement dans une boîte de pièces en vrac.

export interface LegoColor {
  id: number;
  name: string;
  hex: string;
  rgb: [number, number, number];
  lab: Lab;
  common: boolean;
}

const RAW: Array<[number, string, string, boolean]> = [
  [0, 'Noir', '05131D', true],
  [15, 'Blanc', 'FFFFFF', true],
  [71, 'Gris clair', 'A0A5A9', true],
  [72, 'Gris foncé', '6C6E68', true],
  [4, 'Rouge', 'C91A09', true],
  [320, 'Rouge foncé', '720E0F', true],
  [25, 'Orange', 'FE8A18', true],
  [14, 'Jaune', 'F2CD37', true],
  [1, 'Bleu', '0055BF', true],
  [272, 'Bleu foncé', '0A3463', true],
  [2, 'Vert', '237841', true],
  [288, 'Vert foncé', '184632', true],
  [19, 'Beige', 'E4CD9E', true],
  [28, 'Beige foncé', '958A73', true],
  [70, 'Brun rougeâtre', '582A12', true],
  [226, 'Jaune clair vif', 'FFF03A', false],
  [191, 'Orange clair vif', 'F8BB3D', false],
  [484, 'Orange foncé', 'A95500', false],
  [73, 'Bleu moyen', '5A93DB', false],
  [321, 'Azur foncé', '078BC9', false],
  [322, 'Azur moyen', '36AEBF', false],
  [212, 'Bleu clair vif', '9FC3E9', false],
  [9, 'Bleu clair', 'B4D2E3', false],
  [379, 'Bleu sable', '6074A1', false],
  [10, 'Vert vif', '4B9F4A', false],
  [27, 'Citron vert', 'BBE90B', false],
  [326, 'Vert jaunâtre', 'DFEEA5', false],
  [378, 'Vert sable', 'A0BCAC', false],
  [74, 'Vert moyen', '73DCA1', false],
  [3, 'Turquoise foncé', '008F9B', false],
  [323, 'Aqua clair', 'ADC3C0', false],
  [308, 'Brun foncé', '352100', false],
  [84, 'Nougat moyen', 'AA7D55', false],
  [92, 'Nougat', 'D09168', false],
  [78, 'Nougat clair', 'F6D7B3', false],
  [12, 'Saumon', 'F2705E', false],
  [5, 'Rose foncé', 'C870A0', false],
  [13, 'Rose', 'FC97AC', false],
  [29, 'Rose vif', 'E4ADC8', false],
  [26, 'Magenta', '923978', false],
  [22, 'Violet', '81007B', false],
  [85, 'Violet foncé', '3F3691', false],
  [30, 'Lavande moyen', 'AC78BA', false],
  [31, 'Lavande', 'E1D5ED', false],
];

export const PALETTE: LegoColor[] = RAW.map(([id, name, hex, common]) => {
  const rgb = hexToRgb(hex);
  return { id, name, hex, rgb, lab: rgbToLab(rgb[0], rgb[1], rgb[2]), common };
});

/** Indices (dans PALETTE) des couleurs autorisées. */
export function allowedColors(mode: 'all' | 'common'): number[] {
  return PALETTE.map((c, i) => (mode === 'all' || c.common ? i : -1)).filter((i) => i >= 0);
}

/**
 * Couleur de palette la plus proche (distance CIELAB).
 * `lightWeight` < 1 tolère les variations de luminosité (ombres, éclairage des photos).
 */
export function nearestColor(r: number, g: number, b: number, allowed: number[], lightWeight = 1): number {
  const [L, A, B] = rgbToLab(r, g, b);
  const lw = lightWeight * lightWeight;
  let best = allowed[0], bestD = Infinity;
  for (const i of allowed) {
    const c = PALETTE[i].lab;
    const d = lw * (L - c[0]) ** 2 + (A - c[1]) ** 2 + (B - c[2]) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}
