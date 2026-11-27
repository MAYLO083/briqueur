// Couleurs officielles LDraw (codes identiques à ceux de Rebrickable pour ces couleurs).

export interface BrickColor { code: number; name: string; hex: string; trans?: boolean }

const LIST: BrickColor[] = [
  { code: 0, name: 'Noir', hex: '1B2A34' },
  { code: 15, name: 'Blanc', hex: 'F4F4F4' },
  { code: 71, name: 'Gris clair', hex: '969696' },
  { code: 72, name: 'Gris foncé', hex: '646464' },
  { code: 4, name: 'Rouge', hex: 'B40000' },
  { code: 320, name: 'Rouge foncé', hex: '720012' },
  { code: 25, name: 'Orange', hex: 'D67923' },
  { code: 191, name: 'Orange clair', hex: 'FCAC00' },
  { code: 484, name: 'Terre cuite', hex: '91501C' },
  { code: 14, name: 'Jaune', hex: 'FAC80A' },
  { code: 226, name: 'Jaune clair', hex: 'FFEC6C' },
  { code: 27, name: 'Citron vert', hex: 'A5CA18' },
  { code: 10, name: 'Vert vif', hex: '58AB41' },
  { code: 2, name: 'Vert', hex: '00852B' },
  { code: 288, name: 'Vert foncé', hex: '00451A' },
  { code: 322, name: 'Azur', hex: '68C3E2' },
  { code: 321, name: 'Azur foncé', hex: '469BC3' },
  { code: 73, name: 'Bleu moyen', hex: '7396C8' },
  { code: 1, name: 'Bleu', hex: '1E5AA8' },
  { code: 272, name: 'Bleu foncé', hex: '19325A' },
  { code: 22, name: 'Violet', hex: '671F81' },
  { code: 26, name: 'Magenta', hex: '901F76' },
  { code: 5, name: 'Rose foncé', hex: 'D3359D' },
  { code: 29, name: 'Rose vif', hex: 'FF9ECD' },
  { code: 13, name: 'Rose', hex: 'F6A9BB' },
  { code: 19, name: 'Beige', hex: 'D7BA8C' },
  { code: 28, name: 'Beige foncé', hex: '897D62' },
  { code: 78, name: 'Nougat clair', hex: 'FFC995' },
  { code: 92, name: 'Nougat', hex: 'BB805A' },
  { code: 84, name: 'Nougat moyen', hex: 'AA7D55' },
  { code: 70, name: 'Brun', hex: '5F3109' },
  { code: 308, name: 'Brun foncé', hex: '352100' },
  { code: 47, name: 'Transparent', hex: 'FCFCFC', trans: true },
  { code: 40, name: 'Fumé transparent', hex: '635F52', trans: true },
  { code: 43, name: 'Bleu transparent', hex: 'AEE9EF', trans: true },
  { code: 36, name: 'Rouge transparent', hex: 'C91A09', trans: true },
  { code: 46, name: 'Jaune transparent', hex: 'F5CD2F', trans: true },
];

export const COLORS = new Map(LIST.map((c) => [c.code, c]));
export const colorName = (code: number) => COLORS.get(code)?.name ?? `Couleur ${code}`;
export const colorHex = (code: number) => `#${COLORS.get(code)?.hex ?? '999999'}`;

/** Mots de couleur reconnus dans la recherche (sans accents). */
export const COLOR_WORDS: Array<[RegExp, number]> = [
  [/\bnoire?s?\b/, 0], [/\bblanche?s?\b/, 15], [/\bgrise?s?\b/, 71],
  [/\brouge fonce/, 320], [/\bbordeaux\b/, 320], [/\brouges?\b/, 4],
  [/\borange?s?\b/, 25], [/\bjaunes?\b/, 14], [/\bvert fonce/, 288], [/\bvert clair/, 10],
  [/\bverte?s?\b/, 2], [/\bbleu fonce/, 272], [/\bbleu clair/, 322], [/\bturquoise\b/, 322], [/\bbleue?s?\b/, 1],
  [/\bviolette?s?\b/, 22], [/\bmauve?s?\b/, 22], [/\brose fonce/, 5], [/\broses?\b/, 29], [/\bmagenta\b/, 26],
  [/\bbeiges?\b/, 19], [/\bmarron\b/, 70], [/\bbrune?s?\b/, 70],
];
