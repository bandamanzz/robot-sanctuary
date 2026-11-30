import './style.css';
import { loadAllAssets } from './assets/assetLoader';
import { SanctuaryCanvasRenderer } from './renderer/canvasRenderer';
import { SPECIES_LIST } from './robots/registry';
import { EcosystemEngine } from './simulation/ecosystemEngine';
import { SanctuaryUI } from './ui/appUI';

declare global {
  interface Window {
    __SANCTUARY__?: {
      engine: EcosystemEngine;
      ui: SanctuaryUI;
      speciesCount: number;
    };
  }
}

async function bootstrap(): Promise<void> {
  const root = document.querySelector<HTMLElement>('#app');
  if (!root) return;

  root.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100dvh;color:#98a7b6;font-size:13px;">遺跡箱庭の記録を読み込み中…</div>`;

  try {
    const speciesIds = SPECIES_LIST.map((s) => s.id);
    const assets = await loadAllAssets(speciesIds);
    const engine = new EcosystemEngine();

    const ui = new SanctuaryUI(
      root,
      engine,
      {
        createRenderer: (canvas) => new SanctuaryCanvasRenderer(canvas, assets),
      },
      assets
    );

    window.__SANCTUARY__ = {
      engine,
      ui,
      speciesCount: SPECIES_LIST.length,
    };

    let lastTime = performance.now();
    const frame = (now: number) => {
      const dt = Math.max(0.001, (now - lastTime) / 1000);
      lastTime = now;

      engine.step(dt);
      ui.canvasRenderer.render(engine, dt, ui.activeTool);
      ui.tickUI(dt);

      requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    root.innerHTML = `<div style="padding:24px;color:#f2645a;">アセットの読み込みに失敗しました: ${message}</div>`;
  }
}

void bootstrap();
