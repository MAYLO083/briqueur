import { Client, handle_file } from '@gradio/client';

// Génération d'un modèle 3D complet à partir d'UNE seule photo, grâce à des IA
// open source hébergées gratuitement sur Hugging Face (cartes graphiques partagées
// "ZeroGPU", avec un quota quotidien). Rien à installer ni à payer : l'appli envoie
// la photo à l'IA et récupère un fichier 3D (.glb), ensuite transformé en briques.
// Si une IA est saturée ou en panne, on passe automatiquement à la suivante.

export interface AiProvider {
  id: string;
  name: string;
  space: string;
  note: string;
  /** true : le modèle renvoyé a ses couleurs. false : forme seule, coloriée ensuite avec la photo. */
  textured: boolean;
  run: (app: Client, image: Blob, report: (msg: string) => void) => Promise<string>;
}

type FileOut = { url?: string; path?: string; value?: unknown; __type__?: string } | string | null | undefined;

/** Récupère l'adresse du fichier renvoyé (parfois emballé dans un objet « update »). */
const fileUrl = (f: unknown): string => {
  let v = f as FileOut;
  if (v && typeof v === 'object' && v.__type__ === 'update') v = v.value as FileOut;
  if (v && typeof v === 'object' && !v.url && v.value) v = v.value as FileOut;
  if (typeof v === 'string' && v) return v;
  if (v && typeof v === 'object' && v.url) return v.url;
  throw new Error("L'IA n'a pas renvoyé de fichier 3D.");
};

/** Lance un appel et relaie la file d'attente / progression. */
async function call(app: Client, endpoint: string, data: Record<string, unknown> | unknown[], label: string, report: (m: string) => void): Promise<unknown[]> {
  const job = app.submit(endpoint, data);
  for await (const msg of job) {
    if (msg.type === 'status') {
      if (msg.stage === 'error') {
        const m = typeof msg.message === 'string' ? msg.message : JSON.stringify(msg.message ?? '');
        throw new Error(m || `Erreur pendant « ${label} »`);
      }
      if (msg.stage === 'pending' && msg.position != null && msg.position > 0) report(`${label} — file d'attente : position ${msg.position + 1}…`);
      else if (msg.stage === 'pending' || msg.stage === 'generating') {
        const p = msg.progress_data?.[0];
        report(p && p.index != null && p.length ? `${label} — ${Math.round((100 * (p.index + 1)) / p.length)} %` : `${label}…`);
      }
    } else if (msg.type === 'data') {
      return msg.data as unknown[];
    }
  }
  throw new Error(`Pas de réponse pour « ${label} ».`);
}

export const PROVIDERS: AiProvider[] = [
  {
    id: 'trellis',
    name: 'TRELLIS (Microsoft)',
    space: 'trellis-community/TRELLIS',
    note: 'Très bonne qualité, avec textures. Environ 1 minute. Demande un jeton Hugging Face gratuit en pratique.',
    textured: true,
    async run(app, image, report) {
      await call(app, '/start_session', [], 'Ouverture de la session', report).catch(() => undefined);
      const [pre] = await call(app, '/preprocess_image', { image: handle_file(image) }, 'Détourage de la photo', report);
      const out = await call(app, '/generate_and_extract_glb', {
        image: pre, multiimages: [], seed: 0,
        ss_guidance_strength: 7.5, ss_sampling_steps: 12, slat_guidance_strength: 3, slat_sampling_steps: 12,
        multiimage_algo: 'stochastic', mesh_simplify: 0.95, texture_size: 1024,
      }, 'Reconstruction 3D', report);
      return fileUrl(out[1] ?? out[2]);
    },
  },
  {
    id: 'trellis2',
    name: 'TRELLIS 2 (Microsoft)',
    space: 'microsoft/TRELLIS.2',
    note: 'Meilleure qualité, textures détaillées. 1 à 3 minutes. Demande un jeton Hugging Face gratuit en pratique.',
    textured: true,
    async run(app, image, report) {
      await call(app, '/start_session', [], 'Ouverture de la session', report).catch(() => undefined);
      const [pre] = await call(app, '/preprocess_image', { input: handle_file(image) }, 'Détourage de la photo', report);
      await call(app, '/image_to_3d', { image: pre, seed: 0, resolution: '512' }, 'Reconstruction 3D', report);
      const out = await call(app, '/extract_glb', { decimation_target: 150000, texture_size: 1024 }, 'Création du fichier 3D', report);
      return fileUrl(out[1] ?? out[0]);
    },
  },
  {
    id: 'triposg',
    name: 'TripoSG (VAST)',
    space: 'VAST-AI/TripoSG',
    note: 'Formes très nettes, puis textures. 1 à 2 minutes.',
    textured: true,
    async run(app, image, report) {
      await call(app, '/start_session', [], 'Ouverture de la session', report).catch(() => undefined);
      const [seg] = await call(app, '/run_segmentation', { image: handle_file(image) }, 'Détourage de la photo', report);
      const [mesh] = await call(app, '/image_to_3d', {
        image: seg, seed: 0, num_inference_steps: 50, guidance_scale: 7, simplify: true, target_face_num: 100000,
      }, 'Reconstruction 3D', report);
      try {
        const [tex] = await call(app, '/run_texture', { image: handle_file(image), mesh_path: mesh, seed: 0 }, 'Couleurs', report);
        return fileUrl(tex);
      } catch {
        return fileUrl(mesh); // forme sans couleurs : coloriée ensuite avec la photo
      }
    },
  },
  {
    id: 'hunyuan',
    name: 'Hunyuan3D 2 (Tencent) + couleurs de la photo',
    space: 'tencent/Hunyuan3D-2',
    note: "Rapide et léger en quota : l'IA crée la forme, l'appli la colorie avec ta photo (l'arrière prend les couleurs des bords).",
    textured: false,
    async run(app, image, report) {
      const out = await call(app, '/shape_generation', {
        caption: '', image: handle_file(image),
        mv_image_front: null, mv_image_back: null, mv_image_left: null, mv_image_right: null,
        steps: 30, guidance_scale: 5, seed: 1234, octree_resolution: 256,
        check_box_rembg: true, num_chunks: 8000, randomize_seed: true,
      }, 'Reconstruction de la forme', report);
      return fileUrl(out[0]);
    },
  },
];

/** Réduit la photo (les IA travaillent en ~512-1024 px) pour accélérer l'envoi. */
async function shrink(file: Blob, maxDim = 1024): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext('2d')!.drawImage(bmp, 0, 0, cv.width, cv.height);
  bmp.close();
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('Conversion impossible'))), 'image/png'));
}

const connect = (space: string, token: string) =>
  Client.connect(space, { events: ['data', 'status'], ...(token.startsWith('hf_') ? { token: token as `hf_${string}` } : {}) });

async function download(url: string, token: string): Promise<ArrayBuffer> {
  const res = await fetch(url, token.startsWith('hf_') ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
  if (!res.ok) throw new Error(`téléchargement impossible (${res.status})`);
  return res.arrayBuffer();
}

/** Détourage de la photo par IA (sans quota GPU) : image avec fond transparent. */
export async function cutout(image: Blob, token: string): Promise<Blob | null> {
  try {
    const app = await connect('microsoft/TRELLIS.2', token);
    try {
      const [pre] = await call(app, '/preprocess_image', { input: handle_file(image) }, 'Détourage', () => undefined);
      return new Blob([await download(fileUrl(pre), token)], { type: 'image/png' });
    } finally { app.close(); }
  } catch (err) {
    console.warn('Détourage impossible', err);
    return null;
  }
}

export interface AiResult { glb: ArrayBuffer; provider: AiProvider; cutout: Blob | null; }

export async function photoTo3D(photo: Blob, choice: string, token: string, report: (m: string) => void): Promise<AiResult> {
  const order = choice === 'auto' ? PROVIDERS : PROVIDERS.filter((p) => p.id === choice);
  const image = await shrink(photo);
  const errors: string[] = [];
  for (const p of order) {
    try {
      report(`Connexion à ${p.name}…`);
      const app = await connect(p.space, token);
      let url: string;
      try {
        url = await p.run(app, image, (m) => report(`${p.name} : ${m}`));
      } finally {
        app.close();
      }
      report(`${p.name} : téléchargement du modèle 3D…`);
      const glb = await download(url, token);
      let cut: Blob | null = null;
      if (!p.textured || p.id === 'triposg') {
        report('Détourage de la photo pour les couleurs…');
        cut = await cutout(image, token);
      }
      return { glb, provider: p, cutout: cut };
    } catch (err) {
      const msg = (err as Error)?.message ?? String(err);
      console.warn(p.name, err);
      errors.push(`• ${p.name} : ${explain(msg)}`);
      if (order.length > 1) report(`${p.name} indisponible, essai de l'IA suivante…`);
    }
  }
  const quota = errors.some((e) => e.includes('quota'));
  throw new Error(
    `Aucune IA n'a pu générer le modèle.\n${errors.join('\n')}` +
    (quota && !token ? "\n\nAstuce : crée un compte gratuit sur huggingface.co, puis colle ton jeton dans « Options avancées » pour avoir bien plus de quota." : ''),
  );
}

function explain(msg: string): string {
  if (/quota|ZeroGPU|exceeded|GPU limit/i.test(msg)) {
    const wait = msg.match(/Try again in ([0-9:]+)/);
    return `quota gratuit épuisé${wait && wait[1] !== '0:00:00' ? ` (réessayer dans ${wait[1]})` : ''}.`;
  }
  if (/sleeping|paused|building|starting/i.test(msg)) return "l'IA est en cours de démarrage, réessaie dans quelques minutes.";
  return msg.length > 160 ? `${msg.slice(0, 160)}…` : msg;
}
