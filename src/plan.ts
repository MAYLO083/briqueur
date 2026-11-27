import type { Brick } from './bricks';
import { PALETTE } from './palette';

/** Plan vu de dessus d'une couche (l'avant du modèle est en bas). */
export function drawPlan(cv: HTMLCanvasElement, layer: Brick[], below: Brick[] | null, nx: number, nz: number, maxW: number) {
  const cell = Math.max(6, Math.min(28, Math.floor(Math.min(maxW / nx, 420 / nz))));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = nx * cell + 2, H = nz * cell + 2;
  cv.width = W * dpr; cv.height = H * dpr;
  cv.style.width = `${W}px`; cv.style.height = `${H}px`;
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#eef0f3';
  ctx.lineWidth = 1;
  for (let x = 0; x <= nx; x++) { ctx.beginPath(); ctx.moveTo(1 + x * cell, 1); ctx.lineTo(1 + x * cell, H - 1); ctx.stroke(); }
  for (let z = 0; z <= nz; z++) { ctx.beginPath(); ctx.moveTo(1, 1 + z * cell); ctx.lineTo(W - 1, 1 + z * cell); ctx.stroke(); }
  if (below) {
    ctx.fillStyle = '#e4e7ec';
    ctx.strokeStyle = '#c9ced6';
    for (const b of below) {
      ctx.fillRect(1 + b.x * cell, 1 + b.z * cell, b.w * cell, b.d * cell);
      ctx.strokeRect(1.5 + b.x * cell, 1.5 + b.z * cell, b.w * cell - 1, b.d * cell - 1);
    }
  }
  for (const b of layer) {
    const c = PALETTE[b.color];
    const x = 1 + b.x * cell, y = 1 + b.z * cell, w = b.w * cell, h = b.d * cell;
    ctx.fillStyle = `#${c.hex}`;
    ctx.fillRect(x, y, w, h);
    const lum = c.lab[0];
    ctx.strokeStyle = lum < 35 ? '#8a8f99' : '#1d2330';
    ctx.lineWidth = Math.max(1, cell / 10);
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (cell >= 10) {
      ctx.strokeStyle = lum < 35 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.25)';
      ctx.lineWidth = 1;
      for (let dz = 0; dz < b.d; dz++) for (let dx = 0; dx < b.w; dx++) {
        ctx.beginPath();
        ctx.arc(x + (dx + 0.5) * cell, y + (dz + 0.5) * cell, cell * 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}
