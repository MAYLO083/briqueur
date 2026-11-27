import { makeGrid, pack, type RGBGrid } from './voxel';

// Casque de moto intégral de démonstration, décrit mathématiquement
// (coque rouge, bande blanche, visière fumée, aération du menton).

export function demoHelmet(studs: number, unitH: number): RGBGrid {
  const HX = 1.0, HZ = 1.15, Y0 = -0.95, Y1 = 1.1;
  const s = (2 * HZ) / studs;
  const sv = s * unitH;
  const nx = Math.max(1, Math.ceil((2 * HX) / s));
  const nz = studs;
  const ny = Math.max(1, Math.ceil((Y1 - Y0) / sv));
  const g = makeGrid(nx, ny, nz);
  const RED = pack(201, 26, 9), WHITE = pack(255, 255, 255), BLACK = pack(5, 19, 29), GRAY = pack(108, 110, 104);
  for (let iy = 0; iy < ny; iy++) {
    const Y = Y0 + (iy + 0.5) * sv;
    for (let iz = 0; iz < nz; iz++) {
      const Z = -HZ + (iz + 0.5) * s;
      for (let ix = 0; ix < nx; ix++) {
        const X = -HX + (ix + 0.5) * s;
        const outer = (X / HX) ** 2 + ((Y - 0.05) / 1.05) ** 2 + (Z / HZ) ** 2 <= 1;
        if (!outer) continue;
        const cavity = (X / 0.8) ** 2 + ((Y + 0.05) / 0.95) ** 2 + (Z / 0.93) ** 2 <= 1;
        const neck = Y < -0.3 && (X / 0.72) ** 2 + (Z / 0.84) ** 2 <= 1;
        if (cavity || neck) continue;
        let c = RED;
        if (Y < -0.82) c = BLACK;
        else if (Z > 0.3 && Y > -0.38 && Y < 0.22 && Math.abs(X) < 0.8) c = BLACK;
        else if (Z > 0.55 && Y > -0.74 && Y < -0.5 && Math.abs(X) < 0.26) c = GRAY;
        else if (Math.abs(X) < 0.14 && Y > -0.1) c = WHITE;
        g.data[(iy * nz + iz) * nx + ix] = c;
      }
    }
  }
  return g;
}
