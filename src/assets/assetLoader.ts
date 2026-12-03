export interface LoadedAssets {
  tileset: HTMLImageElement;
  objects: HTMLImageElement;
  eggs: HTMLImageElement;
  facilities: HTMLImageElement;
  robots: Map<string, HTMLImageElement>;
}

const silhouetteCache = new Map<string, HTMLCanvasElement>();

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load external PNG asset: ${src}`));
    img.src = src;
  });
}

export async function loadAllAssets(speciesIds: string[]): Promise<LoadedAssets> {
  const rawBase = import.meta.env.BASE_URL || './';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const [tileset, objects, eggs, facilities] = await Promise.all([
    loadImage(`${base}assets/terrain/tileset.png`),
    loadImage(`${base}assets/objects/objects.png`),
    loadImage(`${base}assets/objects/eggs.png`),
    loadImage(`${base}assets/facilities/facilities.png`),
  ]);

  const robots = new Map<string, HTMLImageElement>();
  await Promise.all(
    speciesIds.map(async (id) => {
      const img = await loadImage(`${base}assets/robots/${id}.png`);
      robots.set(id, img);
    })
  );

  return { tileset, objects, eggs, facilities, robots };
}

export function getRobotFrameMetrics(img: HTMLImageElement): { frameW: number; frameH: number; frameCount: number } {
  // Standard sheets have 4 horizontal frames; if user swaps in a single square PNG, support 1 frame gracefully
  const frameCount = img.naturalWidth >= img.naturalHeight * 2 ? 4 : 1;
  return {
    frameW: Math.floor(img.naturalWidth / frameCount),
    frameH: img.naturalHeight,
    frameCount,
  };
}

export function getSilhouetteCanvas(speciesId: string, img: HTMLImageElement): HTMLCanvasElement {
  const cached = silhouetteCache.get(speciesId);
  if (cached) return cached;

  const { frameW, frameH } = getRobotFrameMetrics(img);
  const c = document.createElement('canvas');
  c.width = frameW;
  c.height = frameH;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, frameW, frameH, 0, 0, frameW, frameH);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#25313e';
    ctx.fillRect(0, 0, frameW, frameH);
    ctx.globalCompositeOperation = 'source-over';
  }
  silhouetteCache.set(speciesId, c);
  return c;
}
