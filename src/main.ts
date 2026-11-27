import { COLOR_WORDS, colorHex, colorName } from './colors.ts';
import { modelImage, partThumb, preload } from './ldraw.ts';
import { inventory, refOf, slotOptions, type ModelDef, type Placement, type Step } from './model.ts';
import { MODELS, THEMES } from './models/index.ts';
import { part } from './parts.ts';
import { StepViewer } from './viewer.ts';

// Briqueur : on tape un objet, on obtient un modèle en briques, sa liste de pièces
// et une notice de montage étape par étape, comme dans une boîte achetée en magasin.

const app = document.getElementById('app')!;
let viewer: StepViewer | null = null;
let keyHandler: ((e: KeyboardEvent) => void) | null = null;

const THEME_TINTS = ['#E4E7EE', '#DCEAFB', '#F4E8D6', '#E2F2D8', '#FBE1EA', '#ECE4FA'];
const tintOf = (m: ModelDef) => THEME_TINTS[THEMES.findIndex((t) => t.models.includes(m))] ?? '#DCEAFB';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`;

// ---------------------------------------------------------------------------
// Modèles, couleurs, calculs

type Colors = Record<string, number>;
const findModel = (id: string) => MODELS.find((m) => m.id === id);
const defaults = (m: ModelDef): Colors => Object.fromEntries(m.slots.map((s) => [s.key, s.default]));
function colorsFrom(m: ModelDef, params: URLSearchParams): Colors {
  return Object.fromEntries(m.slots.map((s) => {
    const v = Number(params.get(s.key));
    return [s.key, params.has(s.key) && slotOptions(m)[s.key].includes(v) ? v : s.default];
  }));
}
const query = (c: Colors) => new URLSearchParams(Object.entries(c).map(([k, v]) => [k, String(v)])).toString();
const stepCache = new Map<string, Step[]>();
function stepsOf(m: ModelDef, c: Colors): Step[] {
  const k = `${m.id}?${query(c)}`;
  let s = stepCache.get(k);
  if (!s) { s = m.build(c); stepCache.set(k, s); }
  return s;
}
const allParts = (steps: Step[]) => steps.flatMap((s) => s.add);

function sizeCm(steps: Step[]): string {
  const b = allParts(steps).map((p) => p.box).filter((x): x is NonNullable<Placement['box']> => !!x);
  const span = (a: number[], c: number[]) => Math.max(...c) - Math.min(...a);
  const w = span(b.map((x) => x.x0), b.map((x) => x.x1)) * 0.8;
  const d = span(b.map((x) => x.z0), b.map((x) => x.z1)) * 0.8;
  const h = span(b.map((x) => x.y0), b.map((x) => x.y1)) * 0.32;
  return `${Math.round(w)}×${Math.round(d)}×${Math.round(h)}`;
}

/** Trie l'inventaire comme dans une notice : par couleur puis par taille de pièce. */
function sortedInventory(placements: Placement[]) {
  return inventory(placements).sort((a, b) => a.color - b.color || part(b.part).w * part(b.part).d - part(a.part).w * part(a.part).d);
}

// ---------------------------------------------------------------------------
// Recherche par texte

interface SearchResult { model?: ModelDef; colors?: Colors; text: string }
function search(q: string): SearchResult {
  const n = norm(q);
  const words = n.split(/[^a-z0-9]+/).filter(Boolean);
  let best: ModelDef | undefined, score = 0;
  for (const m of MODELS) {
    let s = 0;
    for (const w of words)
      for (const k of m.keywords) {
        if (w === k) s += 3;
        else if (w.length >= 4 && (k.startsWith(w) || w.startsWith(k))) s += 2;
      }
    if (s > score) { score = s; best = m; }
  }
  if (!best) return { text: q };
  const colors = defaults(best);
  for (const [re, code] of COLOR_WORDS)
    if (re.test(n)) {
      const slot = best.slots.find((s) => slotOptions(best!)[s.key].includes(code));
      if (slot) colors[slot.key] = code;
      break;
    }
  return { model: best, colors, text: q };
}

// ---------------------------------------------------------------------------
// Routage : #/  ·  #/m/<id>?couleurs  ·  #/notice/<id>?couleurs&etape=n

function route() {
  viewer?.dispose();
  viewer = null;
  if (keyHandler) document.removeEventListener('keydown', keyHandler);
  keyHandler = null;
  document.body.style.overflow = '';
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  const params = new URLSearchParams(qs ?? '');
  const parts = path.split('/').filter(Boolean);
  const m = parts[1] ? findModel(parts[1]) : undefined;
  if (parts[0] === 'm' && m) modelPage(m, colorsFrom(m, params));
  else if (parts[0] === 'notice' && m) bookPage(m, colorsFrom(m, params), Number(params.get('etape')) || 1);
  else homePage(params.get('q') ?? '');
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

const topBar = (back?: string) => `
  <header class="top">
    ${back ? `<a class="iconbtn" href="${back}" aria-label="Retour">←</a>` : ''}
    <a class="brand" href="#/"><span class="brick" aria-hidden="true"></span>Briqueur</a>
    <span style="width:44px"></span>
  </header>`;

const legal = `<p class="legal">Briqueur n'est pas affilié au groupe LEGO. LEGO® est une marque du groupe LEGO, qui ne parraine ni n'approuve ce site.
  Modèles 3D des pièces : bibliothèque <a href="https://www.ldraw.org" target="_blank" rel="noopener">LDraw</a> (CC BY 4.0). Références : <a href="https://rebrickable.com" target="_blank" rel="noopener">Rebrickable</a>.</p>`;

// ---------------------------------------------------------------------------
// Accueil

const modelPics = new Map<string, Promise<string>>();
function modelPic(m: ModelDef, c = defaults(m)): Promise<string> {
  const k = `${m.id}?${query(c)}`;
  let p = modelPics.get(k);
  if (!p) { p = modelImage(allParts(stepsOf(m, c)), 520, 390); modelPics.set(k, p); }
  return p;
}

function homePage(q: string) {
  app.innerHTML = `
    ${topBar()}
    <main class="wrap">
      <section class="hero">
        <h1>Qu'est-ce qu'on <em>construit</em> aujourd'hui&nbsp;?</h1>
        <form class="search" id="search" role="search">
          <input id="q" name="q" type="search" autocomplete="off" placeholder="Une fleur, une voiture rouge…" aria-label="Objet à construire" value="${esc(q)}" />
          <button class="btn" type="submit">Créer</button>
        </form>
        <div class="chips">${['une fleur', 'une voiture bleue', 'un sapin', 'une fusée', 'un château', 'un camion jaune', 'un cœur rose'].map((s) => `<button class="chip" type="button">${s}</button>`).join('')}</div>
        <p id="msg" class="notice-msg hidden"></p>
      </section>
      ${THEMES.map((t) => `
      <h2 class="section-title">${esc(t.name)} <small>${plural(t.models.length, 'modèle')}</small></h2>
      <div class="grid">${t.models.map((m) => {
        const st = stepsOf(m, defaults(m));
        return `<a class="card" href="#/m/${m.id}" style="--tint:${tintOf(m)}">
          <div class="pic" data-pic="${m.id}"><div class="skeleton"></div></div>
          <div class="body"><h3>${esc(m.name)}</h3><div class="meta">${plural(allParts(st).length, 'pièce')} · ${plural(st.length, 'étape')}</div></div>
        </a>`;
      }).join('')}</div>`).join('<div style="height:28px"></div>')}
      ${legal}
    </main>`;
  for (const m of MODELS)
    modelPic(m).then((src) => {
      const box = app.querySelector(`[data-pic="${m.id}"]`);
      if (box) box.innerHTML = `<img src="${src}" alt="${esc(m.name)} en briques" />`;
    }).catch(console.error);
  const go = (text: string) => {
    const r = search(text);
    if (r.model) { location.hash = `#/m/${r.model.id}?${query(r.colors!)}`; return; }
    const msg = app.querySelector<HTMLElement>('#msg')!;
    msg.textContent = text.trim()
      ? `Pas encore de modèle pour « ${text.trim()} ». Le catalogue s'agrandit ; en attendant, choisis un modèle ci-dessous.`
      : 'Écris le nom d\'un objet : une fleur, une voiture, une maison…';
    msg.classList.remove('hidden');
  };
  app.querySelector('#search')!.addEventListener('submit', (e) => { e.preventDefault(); go(app.querySelector<HTMLInputElement>('#q')!.value); });
  app.querySelectorAll<HTMLButtonElement>('.chip').forEach((b) => b.addEventListener('click', () => go(b.textContent!)));
  if (q) go(q);
}

// ---------------------------------------------------------------------------
// Fiche du modèle

function inventoryHtml(placements: Placement[]): string {
  return sortedInventory(placements).map((e) => `
    <div class="piece">
      <span class="qty">${e.qty}×</span>
      <div class="ph" data-thumb="${e.part}|${e.color}"></div>
      <div class="nm">${esc(part(e.part).name)}</div>
      <div class="rf">${esc(colorName(e.color))} · réf. ${refOf(e.part)}</div>
    </div>`).join('');
}

/** Remplace les cases vides par les images des pièces, au fur et à mesure. */
function fillThumbs(root: ParentNode, size = 160) {
  root.querySelectorAll<HTMLElement>('[data-thumb]').forEach((el) => {
    const [id, c] = el.dataset.thumb!.split('|');
    partThumb(id, Number(c), size).then((src) => {
      const img = new Image();
      img.src = src;
      img.alt = '';
      img.className = el.className;
      el.replaceWith(img);
    }).catch(console.error);
  });
}

function modelPage(m: ModelDef, colors: Colors) {
  app.innerHTML = `
    ${topBar('#/')}
    <main class="wrap">
      <section class="model">
        <div class="stage3d" id="stage" style="--tint:${tintOf(m)}">
          <div class="loading" id="loading">Chargement des pièces…</div>
          <span class="stage-hint">Fais tourner le modèle avec le doigt</span>
        </div>
        <div>
          <h1>${esc(m.name)}</h1>
          <p class="desc">${esc(m.description)}</p>
          <div class="stats" id="stats"></div>
          <div id="slots"></div>
          <a class="btn big" id="start" href="#">Commencer la construction →</a>
        </div>
      </section>
      <div class="inv-head"><h2>Les pièces</h2><span class="meta" id="invcount"></span></div>
      <div class="inventory" id="inv"></div>
      ${legal}
    </main>`;
  const stage = app.querySelector<HTMLElement>('#stage')!;
  viewer = new StepViewer(stage);
  const v = viewer;

  const update = async () => {
    const steps = stepsOf(m, colors);
    const all = allParts(steps);
    history.replaceState(null, '', `#/m/${m.id}?${query(colors)}`);
    app.querySelector('#stats')!.innerHTML = `
      <div class="stat"><b>${all.length}</b><span>pièces</span></div>
      <div class="stat"><b>${steps.length}</b><span>étapes</span></div>
      <div class="stat"><b>${sizeCm(steps)}</b><span>cm</span></div>`;
    app.querySelector('#slots')!.innerHTML = m.slots.map((s) => `
      <div class="slot">
        <div class="slot-label">${esc(s.label)} <span>${esc(colorName(colors[s.key]))}</span></div>
        <div class="swatches" role="group" aria-label="${esc(s.label)}">${slotOptions(m)[s.key].map((c) => `
          <button class="swatch" data-slot="${s.key}" data-color="${c}" aria-pressed="${c === colors[s.key]}" title="${esc(colorName(c))}" style="background:${colorHex(c)}"></button>`).join('')}
        </div>
      </div>`).join('');
    app.querySelectorAll<HTMLButtonElement>('.swatch').forEach((b) => b.addEventListener('click', () => {
      colors = { ...colors, [b.dataset.slot!]: Number(b.dataset.color) };
      update();
    }));
    app.querySelector<HTMLAnchorElement>('#start')!.href = `#/notice/${m.id}?${query(colors)}&etape=1`;
    app.querySelector('#invcount')!.textContent = `${plural(inventory(all).length, 'sorte')} · ${all.length} au total`;
    const inv = app.querySelector<HTMLElement>('#inv')!;
    inv.innerHTML = inventoryHtml(all);
    fillThumbs(inv);
    await v.setModel(steps);
    v.showStep(Infinity, false);
    app.querySelector('#loading')?.remove();
  };
  update().catch((e) => { console.error(e); app.querySelector('#loading')!.textContent = 'Impossible de charger les pièces.'; });
}

// ---------------------------------------------------------------------------
// Notice de montage

function bookPage(m: ModelDef, colors: Colors, start: number) {
  const steps = stepsOf(m, colors);
  const total = steps.length;
  const back = `#/m/${m.id}?${query(colors)}`;
  app.innerHTML = `
    <div class="book">
      <div class="book-top">
        <a class="iconbtn" href="${back}" aria-label="Fermer la notice">✕</a>
        <div class="book-title">${esc(m.name)}</div>
        <button class="iconbtn" id="recenter" aria-label="Recentrer la vue">⟲</button>
      </div>
      <div class="progress"><i id="bar"></i></div>
      <div class="book-stage" id="stage">
        <div class="loading" id="loading">Préparation de la notice…</div>
        <div class="callout hidden" id="callout"></div>
        <div class="done hidden" id="done">
          <div class="bubble">
            <h2>Bravo&nbsp;!</h2>
            <p>Ton modèle « ${esc(m.name)} » est terminé.</p>
            <a class="btn" href="${back}">Retour au modèle</a>
          </div>
        </div>
      </div>
      <div class="book-bottom">
        <button class="navbtn" id="prev" aria-label="Étape précédente">←</button>
        <div class="steptext" id="steptext"></div>
        <button class="navbtn next" id="next" aria-label="Étape suivante">→</button>
      </div>
    </div>`;
  document.body.style.overflow = 'hidden';
  const stage = app.querySelector<HTMLElement>('#stage')!;
  viewer = new StepViewer(stage);
  const v = viewer;
  let i = Math.min(Math.max(1, start), total + 1); // total + 1 = page « terminé »

  const show = (animate: boolean) => {
    history.replaceState(null, '', `#/notice/${m.id}?${query(colors)}&etape=${i}`);
    const finished = i > total;
    app.querySelector<HTMLElement>('#bar')!.style.width = `${(Math.min(i, total) / total) * 100}%`;
    app.querySelector<HTMLButtonElement>('#prev')!.disabled = i <= 1;
    app.querySelector<HTMLButtonElement>('#next')!.disabled = finished;
    app.querySelector('#steptext')!.innerHTML = finished ? '<b>Terminé</b>' : `<b>Étape ${i}</b>sur ${total}`;
    app.querySelector('#done')!.classList.toggle('hidden', !finished);
    const callout = app.querySelector<HTMLElement>('#callout')!;
    callout.classList.toggle('hidden', finished);
    if (!finished) {
      callout.innerHTML = `<div class="stepno">${i}</div><div class="need">${sortedInventory(steps[i - 1].add).map((e) => `
        <figure><div class="ph" data-thumb="${e.part}|${e.color}"></div><figcaption>${e.qty}×</figcaption></figure>`).join('')}</div>`;
      fillThumbs(callout, 120);
    }
    v.showStep(finished ? Infinity : i - 1, animate);
  };

  const go = (d: number) => { const n = Math.min(total + 1, Math.max(1, i + d)); if (n !== i) { i = n; show(d === 1); } };
  app.querySelector('#prev')!.addEventListener('click', () => go(-1));
  app.querySelector('#next')!.addEventListener('click', () => go(1));
  app.querySelector('#recenter')!.addEventListener('click', () => v.resetView());
  keyHandler = (e) => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') go(-1); };
  document.addEventListener('keydown', keyHandler);
  // glisser horizontalement en bas de l'écran pour changer d'étape
  let sx = 0;
  const bottom = app.querySelector<HTMLElement>('.book-bottom')!;
  bottom.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  bottom.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });

  preload(allParts(steps))
    .then(() => v.setModel(steps))
    .then(() => { app.querySelector('#loading')?.remove(); show(false); })
    .catch((e) => { console.error(e); app.querySelector('#loading')!.textContent = 'Impossible de charger les pièces.'; });
}

route();

// accès pour les tests
(window as unknown as Record<string, unknown>).__briqueur = { MODELS, search };
