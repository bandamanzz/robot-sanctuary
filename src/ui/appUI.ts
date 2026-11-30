import { getRobotFrameMetrics, getSilhouetteCanvas, type LoadedAssets } from '../assets/assetLoader';
import { SPECIES_LIST, SPECIES_MAP, TIER_LABELS } from '../robots/registry';
import type { SanctuaryCanvasRenderer } from '../renderer/canvasRenderer';
import type { EcosystemEngine } from '../simulation/ecosystemEngine';
import type { DrawerMode, SpeciesTier, ToolMode } from '../types/simulation';
import { TIME_PHASE_LABELS, WEATHER_LABELS } from '../world/weatherAndTime';

export class SanctuaryUI {
  private engine: EcosystemEngine;
  private renderer: SanctuaryCanvasRenderer;
  private assets: LoadedAssets;

  public activeTool: ToolMode = 'observe';
  private activeDrawer: DrawerMode = 'none';
  private dexFilter: 'all' | SpeciesTier = 'all';

  // DOM Elements
  private dayPhaseEl!: HTMLElement;
  private weatherEl!: HTMLElement;
  private diaryLinesEl!: HTMLElement;
  private diarySummaryEl!: HTMLElement;
  private dexBtnEl!: HTMLButtonElement;
  private audioBtnEl!: HTMLButtonElement;
  private toolCueEl!: HTMLElement;
  private viewportEl!: HTMLElement;

  private trackerPanelEl!: HTMLElement;
  private trackerCodeEl!: HTMLElement;
  private trackerNameEl!: HTMLElement;
  private trackerStatusEl!: HTMLElement;
  private trackerEnergyEl!: HTMLElement;
  private trackerAgeEl!: HTMLElement;

  private drawerBackdropEl!: HTMLElement;
  private drawerTitleEl!: HTMLElement;
  private drawerSubtitleEl!: HTMLElement;
  private drawerFilterBarEl!: HTMLElement;
  private drawerBodyEl!: HTMLElement;
  private confirmModalEl!: HTMLElement;

  private speedButtons = new Map<number, HTMLButtonElement>();
  private toolButtons = new Map<ToolMode, HTMLButtonElement>();
  private dexCanvases: Array<{ canvas: HTMLCanvasElement; speciesId: string; discovered: boolean }> = [];
  private dexAnimFrame = 0;
  private dexAnimTimer = 0;
  private uiRefreshTimer = 0;

  // Pointer drag vs click state
  private isDragging = false;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartX = 0;
  private camStartY = 0;

  constructor(root: HTMLElement, engine: EcosystemEngine, rendererOpt: { createRenderer: (canvas: HTMLCanvasElement) => SanctuaryCanvasRenderer }, assets: LoadedAssets) {
    this.engine = engine;
    this.assets = assets;

    this.buildDOM(root);
    const canvas = root.querySelector<HTMLCanvasElement>('#sanctuary-canvas')!;
    this.renderer = rendererOpt.createRenderer(canvas);

    this.bindEvents(canvas);
    this.refreshDiaryStrip();
    this.refreshTopStatus();
    this.syncControlStates();

    this.engine.onDiaryUpdated = () => {
      this.refreshDiaryStrip();
      if (this.activeDrawer === 'diary') {
        this.renderDrawerContent();
      }
    };

    this.engine.onDiscoveryUpdated = () => {
      this.syncDexButtonCount();
      if (this.activeDrawer === 'encyclopedia') {
        this.renderDrawerContent();
      }
    };
  }

  public get canvasRenderer(): SanctuaryCanvasRenderer {
    return this.renderer;
  }

  private buildDOM(root: HTMLElement): void {
    root.innerHTML = `
      <header class="top-bar" id="top-bar">
        <div class="brand-cluster">
          <h1 class="app-title">遺跡箱庭の観察日記</h1>
          <div class="world-status">
            <span id="status-day-phase" class="mono-num">1日目・昼下がり</span>
            <span class="status-sep">/</span>
            <span id="status-weather" class="weather-label">穏やかな晴天</span>
          </div>
        </div>

        <div class="controls-cluster">
          <div class="btn-group" role="group" aria-label="時間速度">
            <button id="speed-0" class="bar-btn mono-num" data-speed="0" title="一時停止">||</button>
            <button id="speed-1" class="bar-btn mono-num is-active" data-speed="1" title="等倍速">1x</button>
            <button id="speed-2" class="bar-btn mono-num" data-speed="2" title="2倍速">2x</button>
            <button id="speed-5" class="bar-btn mono-num" data-speed="5" title="5倍速">5x</button>
          </div>

          <div class="btn-group" role="group" aria-label="介入ツール">
            <button id="tool-observe" class="bar-btn is-active" data-tool="observe">観察</button>
            <button id="tool-sluice" class="bar-btn" data-tool="sluice">水門</button>
            <button id="tool-crystal" class="bar-btn" data-tool="crystal">結晶投下</button>
            <button id="tool-part" class="bar-btn" data-tool="part">パーツ配置</button>
          </div>

          <div class="btn-group" role="group" aria-label="環境音と記録">
            <button id="btn-audio" class="bar-btn" title="Web Audio 環境音の切替">環境音 OFF</button>
            <button id="btn-dex" class="bar-btn">図鑑 <span class="mono-num" id="dex-count-inline">0/0</span></button>
            <button id="btn-diary" class="bar-btn">日記履歴</button>
            <button id="btn-stats" class="bar-btn">統計</button>
            <button id="btn-reset" class="bar-btn danger-btn" title="箱庭の初期化">初期化</button>
          </div>
        </div>
      </header>

      <main class="viewport-stage" id="viewport-stage">
        <canvas id="sanctuary-canvas"></canvas>

        <div class="tool-cue" id="tool-cue" hidden></div>

        <aside class="tracker-panel" id="tracker-panel" hidden>
          <div class="tracker-head">
            <div>
              <span class="tracker-code" id="tracker-code">ANT-01</span>
              <span class="tracker-name" id="tracker-name">行進アリ機</span>
            </div>
            <button class="tracker-close" id="tracker-close" title="追尾を解除">×</button>
          </div>
          <div class="tracker-rows">
            <span class="tracker-label">現在の様子</span>
            <span class="tracker-val" id="tracker-status">巡回中</span>
            <span class="tracker-label">エネルギー</span>
            <span class="tracker-val mono-num" id="tracker-energy">88%</span>
            <span class="tracker-label">稼働日数</span>
            <span class="tracker-val mono-num" id="tracker-age">0.4日</span>
          </div>
        </aside>

        <div class="canvas-corner-controls">
          <div class="mini-hud-box" id="sluice-quick-bar" hidden>
            <button class="bar-btn" id="quick-gate-0">北水門</button>
            <button class="bar-btn" id="quick-gate-1">西水門</button>
            <button class="bar-btn" id="quick-gate-2">東水門</button>
          </div>
          <div class="mini-hud-box">
            <button class="bar-btn mono-num" id="zoom-out" title="縮小">−</button>
            <button class="bar-btn mono-num" id="zoom-reset" title="全体表示">2x</button>
            <button class="bar-btn mono-num" id="zoom-in" title="拡大">＋</button>
          </div>
        </div>
      </main>

      <footer class="diary-strip" id="diary-strip">
        <div class="diary-latest-list" id="diary-latest-list"></div>
        <div class="diary-meta-right mono-num" id="diary-summary-meta"></div>
      </footer>

      <div class="drawer-backdrop" id="drawer-backdrop" hidden>
        <section class="drawer-sheet" role="dialog" aria-modal="true">
          <div class="drawer-header">
            <div class="drawer-title-group">
              <h2 class="drawer-title" id="drawer-title">発見図鑑</h2>
              <span class="drawer-subtitle" id="drawer-subtitle"></span>
            </div>
            <button class="bar-btn" id="drawer-close">閉じる</button>
          </div>
          <div class="drawer-filter-bar" id="drawer-filter-bar" hidden></div>
          <div class="drawer-body" id="drawer-body"></div>
        </section>
      </div>

      <div class="confirm-modal" id="confirm-modal" hidden>
        <div class="confirm-box">
          <h3 class="confirm-title">箱庭の記録を初期化しますか？</h3>
          <p class="confirm-desc">現在の箱庭の状態・観察日記・発見図鑑をすべてリセットし、1日目の朝から新しく観察を始めます。</p>
          <div class="confirm-actions">
            <div class="btn-group">
              <button class="bar-btn" id="confirm-cancel">キャンセル</button>
              <button class="bar-btn danger-btn" id="confirm-accept">初期化する</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.dayPhaseEl = root.querySelector('#status-day-phase')!;
    this.weatherEl = root.querySelector('#status-weather')!;
    this.diaryLinesEl = root.querySelector('#diary-latest-list')!;
    this.diarySummaryEl = root.querySelector('#diary-summary-meta')!;
    this.dexBtnEl = root.querySelector('#btn-dex')!;
    this.audioBtnEl = root.querySelector('#btn-audio')!;
    this.toolCueEl = root.querySelector('#tool-cue')!;
    this.viewportEl = root.querySelector('#viewport-stage')!;

    this.trackerPanelEl = root.querySelector('#tracker-panel')!;
    this.trackerCodeEl = root.querySelector('#tracker-code')!;
    this.trackerNameEl = root.querySelector('#tracker-name')!;
    this.trackerStatusEl = root.querySelector('#tracker-status')!;
    this.trackerEnergyEl = root.querySelector('#tracker-energy')!;
    this.trackerAgeEl = root.querySelector('#tracker-age')!;

    this.drawerBackdropEl = root.querySelector('#drawer-backdrop')!;
    this.drawerTitleEl = root.querySelector('#drawer-title')!;
    this.drawerSubtitleEl = root.querySelector('#drawer-subtitle')!;
    this.drawerFilterBarEl = root.querySelector('#drawer-filter-bar')!;
    this.drawerBodyEl = root.querySelector('#drawer-body')!;
    this.confirmModalEl = root.querySelector('#confirm-modal')!;

    for (const spd of [0, 1, 2, 5]) {
      const btn = root.querySelector<HTMLButtonElement>(`#speed-${spd}`)!;
      this.speedButtons.set(spd, btn);
    }
    for (const tool of ['observe', 'sluice', 'crystal', 'part'] as ToolMode[]) {
      const btn = root.querySelector<HTMLButtonElement>(`#tool-${tool}`)!;
      this.toolButtons.set(tool, btn);
    }
  }

  private bindEvents(canvas: HTMLCanvasElement): void {
    // Speed buttons
    for (const [spd, btn] of this.speedButtons.entries()) {
      btn.addEventListener('click', () => {
        this.engine.speedMultiplier = spd as 0 | 1 | 2 | 5;
        this.syncControlStates();
      });
    }

    // Tool buttons
    for (const [tool, btn] of this.toolButtons.entries()) {
      btn.addEventListener('click', () => {
        this.activeTool = tool;
        this.syncControlStates();
      });
    }

    // Quick sluice buttons
    this.engine.map.sluiceGates.forEach((gate, idx) => {
      const qBtn = document.querySelector<HTMLButtonElement>(`#quick-gate-${idx}`);
      qBtn?.addEventListener('click', () => {
        const wx = (gate.tx + 0.5) * this.engine.cellTileSize;
        const wy = (gate.ty + 0.5) * this.engine.cellTileSize;
        this.engine.playerToggleSluiceAt(wx, wy);
        this.syncControlStates();
        this.refreshTopStatus();
      });
    });

    // Audio toggle
    this.audioBtnEl.addEventListener('click', () => {
      const on = this.engine.audio.toggle();
      this.audioBtnEl.textContent = on ? '環境音 ON' : '環境音 OFF';
      this.audioBtnEl.classList.toggle('is-audio-on', on);
    });

    // Drawers
    this.dexBtnEl.addEventListener('click', () => this.toggleDrawer('encyclopedia'));
    document.querySelector('#btn-diary')?.addEventListener('click', () => this.toggleDrawer('diary'));
    document.querySelector('#btn-stats')?.addEventListener('click', () => this.toggleDrawer('stats'));
    document.querySelector('#drawer-close')?.addEventListener('click', () => this.toggleDrawer('none'));
    this.drawerBackdropEl.addEventListener('click', (ev) => {
      if (ev.target === this.drawerBackdropEl) this.toggleDrawer('none');
    });

    // Reset confirmation
    document.querySelector('#btn-reset')?.addEventListener('click', () => {
      this.confirmModalEl.hidden = false;
    });
    document.querySelector('#confirm-cancel')?.addEventListener('click', () => {
      this.confirmModalEl.hidden = true;
    });
    document.querySelector('#confirm-accept')?.addEventListener('click', () => {
      this.confirmModalEl.hidden = true;
      this.engine.resetSanctuary();
      this.syncControlStates();
      this.refreshTopStatus();
      this.refreshDiaryStrip();
      if (this.activeDrawer !== 'none') {
        this.renderDrawerContent();
      }
    });

    // Tracker close
    document.querySelector('#tracker-close')?.addEventListener('click', () => {
      this.engine.trackedRobotId = null;
      this.trackerPanelEl.hidden = true;
    });

    // Zoom controls
    const zoomResetBtn = document.querySelector<HTMLButtonElement>('#zoom-reset')!;
    const updateZoomLabel = () => {
      zoomResetBtn.textContent = `${this.renderer.zoom}x`;
    };
    document.querySelector('#zoom-in')?.addEventListener('click', () => {
      this.renderer.setZoom(this.renderer.zoom + 1);
      updateZoomLabel();
    });
    document.querySelector('#zoom-out')?.addEventListener('click', () => {
      this.renderer.setZoom(this.renderer.zoom - 1);
      updateZoomLabel();
    });
    zoomResetBtn.addEventListener('click', () => {
      this.renderer.setZoom(2);
      this.renderer.camX = 480;
      this.renderer.camY = 304;
      this.engine.trackedRobotId = null;
      updateZoomLabel();
    });

    // Canvas wheel zoom
    canvas.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        const dir = ev.deltaY < 0 ? 1 : -1;
        this.renderer.setZoom(this.renderer.zoom + dir);
        updateZoomLabel();
      },
      { passive: false }
    );

    // Canvas pointer drag & click interactions
    canvas.addEventListener('pointerdown', (ev) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = ev.clientX;
      this.dragStartY = ev.clientY;
      this.camStartX = this.renderer.camX;
      this.camStartY = this.renderer.camY;
      canvas.setPointerCapture(ev.pointerId);
    });

    canvas.addEventListener('pointermove', (ev) => {
      if (!this.isDragging) return;
      const dx = ev.clientX - this.dragStartX;
      const dy = ev.clientY - this.dragStartY;
      if (Math.hypot(dx, dy) > 5) {
        this.dragMoved = true;
        this.engine.trackedRobotId = null;
        const dpr = canvas.width / Math.max(1, canvas.getBoundingClientRect().width);
        this.renderer.camX = this.camStartX - (dx * dpr) / this.renderer.zoom;
        this.renderer.camY = this.camStartY - (dy * dpr) / this.renderer.zoom;
        this.renderer.clampCamera();
      }
    });

    canvas.addEventListener('pointerup', (ev) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (!this.dragMoved) {
        this.handleCanvasClick(ev.clientX, ev.clientY);
      }
    });

    window.addEventListener('resize', () => {
      this.renderer.resizeToContainer();
      updateZoomLabel();
    });
    updateZoomLabel();
  }

  private handleCanvasClick(clientX: number, clientY: number): void {
    const world = this.renderer.screenToWorld(clientX, clientY);

    if (this.activeTool === 'sluice') {
      this.engine.playerToggleSluiceAt(world.x, world.y);
      this.syncControlStates();
      return;
    }

    if (this.activeTool === 'crystal') {
      this.engine.playerDropCrystal(world.x, world.y);
      return;
    }

    if (this.activeTool === 'part') {
      this.engine.playerPlaceAncientPart(world.x, world.y);
      return;
    }

    // Observe mode: click robot to follow, or click directly on a sluice gate to toggle!
    const bot = this.engine.findRobotAtPixel(world.x, world.y);
    if (bot) {
      this.engine.trackedRobotId = bot.id;
      this.updateTrackerHUD();
      return;
    }

    if (this.engine.playerToggleSluiceAt(world.x, world.y)) {
      this.syncControlStates();
      return;
    }

    this.engine.trackedRobotId = null;
    this.trackerPanelEl.hidden = true;
  }

  private syncControlStates(): void {
    for (const [spd, btn] of this.speedButtons.entries()) {
      btn.classList.toggle('is-active', this.engine.speedMultiplier === spd);
    }
    for (const [tool, btn] of this.toolButtons.entries()) {
      btn.classList.toggle('is-active', this.activeTool === tool);
    }

    this.viewportEl.classList.toggle('tool-action', this.activeTool !== 'observe');

    const sluiceBar = document.querySelector<HTMLElement>('#sluice-quick-bar');
    if (sluiceBar) {
      sluiceBar.hidden = this.activeTool !== 'sluice';
      this.engine.map.sluiceGates.forEach((gate, idx) => {
        const qBtn = document.querySelector<HTMLButtonElement>(`#quick-gate-${idx}`);
        if (qBtn) {
          qBtn.textContent = `${gate.name}:${gate.isOpen ? '開' : '閉'}`;
          qBtn.classList.toggle('is-active', gate.isOpen);
        }
      });
    }

    if (this.activeTool === 'observe') {
      this.toolCueEl.hidden = true;
    } else if (this.activeTool === 'sluice') {
      this.toolCueEl.hidden = false;
      this.toolCueEl.textContent = 'マップ上の水門（または右下の北・西・東水門ボタン）をクリックして水位を調整';
    } else if (this.activeTool === 'crystal') {
      this.toolCueEl.hidden = false;
      this.toolCueEl.textContent = '任意の場所をクリックして光のエネルギー結晶を投下';
    } else if (this.activeTool === 'part') {
      this.toolCueEl.hidden = false;
      this.toolCueEl.textContent = '石畳や苔の上をクリックして古代パーツ（歯車・石材）を配置';
    }

    this.syncDexButtonCount();
  }

  private syncDexButtonCount(): void {
    const countSpan = document.querySelector('#dex-count-inline');
    if (!countSpan) return;
    const total = SPECIES_LIST.length;
    const found = SPECIES_LIST.filter((s) => Boolean(this.engine.discovered[s.id])).length;
    countSpan.textContent = `${found}/${total}`;
  }

  public tickUI(realDt: number): void {
    this.uiRefreshTimer += realDt;
    if (this.uiRefreshTimer >= 0.35) {
      this.uiRefreshTimer = 0;
      this.refreshTopStatus();
      this.updateTrackerHUD();
    }

    // Animate live pixel-art canvases when Encyclopedia drawer is open
    if (this.activeDrawer === 'encyclopedia' && this.dexCanvases.length > 0) {
      this.dexAnimTimer += realDt;
      if (this.dexAnimTimer >= 0.28) {
        this.dexAnimTimer = 0;
        this.dexAnimFrame = (this.dexAnimFrame + 1) % 4;
        this.paintDexSprites();
      }
    }
  }

  private refreshTopStatus(): void {
    this.dayPhaseEl.textContent = `${this.engine.day}日目・${TIME_PHASE_LABELS[this.engine.timePhase]}`;
    this.weatherEl.textContent = WEATHER_LABELS[this.engine.weather];
    this.weatherEl.classList.toggle('is-special', this.engine.weather !== 'clear');

    const waterPct = Math.round(this.engine.map.waterRatio * 100);
    const openGates = this.engine.map.openGateCount;
    this.diarySummaryEl.textContent = `稼働 ${this.engine.robots.length}機 | 水面積 ${waterPct}% | 水門 ${openGates}/3開`;
  }

  private refreshDiaryStrip(): void {
    const latest = this.engine.diary.entries.slice(0, 2);
    this.diaryLinesEl.innerHTML = latest
      .map((entry, i) => {
        const cls = [
          'diary-line',
          i === 1 ? 'is-older' : '',
          entry.isLegendary ? 'is-legendary' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<div class="${cls}"><span class="diary-day-tag">${entry.day}日目・${entry.phaseLabel}</span>${this.escapeHtml(entry.text)}</div>`;
      })
      .join('');
  }

  private updateTrackerHUD(): void {
    if (!this.engine.trackedRobotId) {
      this.trackerPanelEl.hidden = true;
      return;
    }
    const bot = this.engine.robots.find((r) => r.id === this.engine.trackedRobotId);
    if (!bot) {
      this.engine.trackedRobotId = null;
      this.trackerPanelEl.hidden = true;
      return;
    }
    const sp = SPECIES_MAP.get(bot.speciesId);
    this.trackerPanelEl.hidden = false;
    this.trackerCodeEl.textContent = bot.uid;
    this.trackerNameEl.textContent = sp ? sp.name : bot.speciesId;
    this.trackerStatusEl.textContent = bot.statusText;
    this.trackerEnergyEl.textContent = `${Math.round(bot.energy)}%`;
    this.trackerAgeEl.textContent = `${bot.ageDays.toFixed(1)}日`;
  }

  private toggleDrawer(mode: DrawerMode): void {
    if (this.activeDrawer === mode || mode === 'none') {
      this.activeDrawer = 'none';
      this.drawerBackdropEl.hidden = true;
      this.dexCanvases = [];
      return;
    }
    this.activeDrawer = mode;
    this.drawerBackdropEl.hidden = false;
    this.renderDrawerContent();
  }

  private renderDrawerContent(): void {
    this.dexCanvases = [];
    if (this.activeDrawer === 'encyclopedia') {
      this.renderEncyclopedia();
    } else if (this.activeDrawer === 'diary') {
      this.renderDiaryHistory();
    } else if (this.activeDrawer === 'stats') {
      this.renderStatsView();
    }
  }

  private renderEncyclopedia(): void {
    const total = SPECIES_LIST.length;
    const found = SPECIES_LIST.filter((s) => Boolean(this.engine.discovered[s.id])).length;
    this.drawerTitleEl.textContent = '発見図鑑';
    this.drawerSubtitleEl.textContent = `確認済み ${found} / 全${total}種`;

    this.drawerFilterBarEl.hidden = false;
    const tabs: Array<{ key: 'all' | SpeciesTier; label: string }> = [
      { key: 'all', label: `すべて (${total})` },
      { key: 'tiny', label: `極小 (${SPECIES_LIST.filter((s) => s.tier === 'tiny').length})` },
      { key: 'medium', label: `中型 (${SPECIES_LIST.filter((s) => s.tier === 'medium').length})` },
      { key: 'large', label: `大型 (${SPECIES_LIST.filter((s) => s.tier === 'large').length})` },
      { key: 'phenomenon', label: `現象連動 (${SPECIES_LIST.filter((s) => s.tier === 'phenomenon').length})` },
      { key: 'legendary', label: `真の希少 (${SPECIES_LIST.filter((s) => s.tier === 'legendary').length})` },
    ];

    this.drawerFilterBarEl.innerHTML = `<div class="btn-group">${tabs
      .map(
        (t) =>
          `<button class="bar-btn ${this.dexFilter === t.key ? 'is-active' : ''}" data-dex-filter="${t.key}">${t.label}</button>`
      )
      .join('')}</div>`;

    this.drawerFilterBarEl.querySelectorAll<HTMLButtonElement>('[data-dex-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dexFilter = (btn.dataset.dexFilter as 'all' | SpeciesTier) || 'all';
        this.renderEncyclopedia();
      });
    });

    const filtered = SPECIES_LIST.filter((sp) => this.dexFilter === 'all' || sp.tier === this.dexFilter);

    this.drawerBodyEl.innerHTML = `<div class="dex-grid">${filtered
      .map((sp) => {
        const rec = this.engine.discovered[sp.id];
        const isFound = Boolean(rec);
        const noStr = `No.${String(sp.dexNumber).padStart(2, '0')}`;
        const cellCls = [
          'dex-cell',
          isFound && sp.tier === 'legendary' ? 'is-legendary-discovered' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const tierCls = sp.tier === 'legendary' ? 'dex-tier-tag tier-legendary' : 'dex-tier-tag';
        return `
          <article class="${cellCls}">
            <div class="dex-sprite-box">
              <canvas class="dex-sprite-canvas" data-dex-sp="${sp.id}" width="64" height="64"></canvas>
            </div>
            <div class="dex-info">
              <div class="dex-meta-line">
                <span class="mono-num">${noStr}</span>
                <span class="${tierCls}">${TIER_LABELS[sp.tier]}</span>
              </div>
              <div class="dex-name ${isFound ? '' : 'is-unknown'}">
                ${isFound ? this.escapeHtml(sp.name) : '？？？？？'}
              </div>
              <p class="dex-desc ${isFound ? '' : 'is-hint'}">
                ${isFound ? this.escapeHtml(sp.description) : `出現ヒント：${this.escapeHtml(sp.undiscoveredHint)}`}
              </p>
            </div>
          </article>
        `;
      })
      .join('')}</div>`;

    this.drawerBodyEl.querySelectorAll<HTMLCanvasElement>('[data-dex-sp]').forEach((canvas) => {
      const speciesId = canvas.dataset.dexSp!;
      const discovered = Boolean(this.engine.discovered[speciesId]);
      this.dexCanvases.push({ canvas, speciesId, discovered });
    });
    this.paintDexSprites();
  }

  private paintDexSprites(): void {
    for (const item of this.dexCanvases) {
      const img = this.assets.robots.get(item.speciesId);
      if (!img) continue;
      const ctx = item.canvas.getContext('2d');
      if (!ctx) continue;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 64, 64);

      const { frameW, frameH, frameCount } = getRobotFrameMetrics(img);
      const scale = frameW <= 16 ? 3 : frameW <= 30 ? 2 : 1;
      const dw = frameW * scale;
      const dh = frameH * scale;
      const dx = Math.floor((64 - dw) / 2);
      const dy = Math.floor((64 - dh) / 2);

      if (item.discovered) {
        const f = this.dexAnimFrame % frameCount;
        ctx.drawImage(img, f * frameW, 0, frameW, frameH, dx, dy, dw, dh);
      } else {
        const sil = getSilhouetteCanvas(item.speciesId, img);
        ctx.drawImage(sil, 0, 0, frameW, frameH, dx, dy, dw, dh);
      }
    }
  }

  private renderDiaryHistory(): void {
    this.drawerTitleEl.textContent = '観察日記の全履歴';
    this.drawerSubtitleEl.textContent = `記録数 ${this.engine.diary.entries.length}件`;
    this.drawerFilterBarEl.hidden = true;

    this.drawerBodyEl.innerHTML = `<div class="history-list">${this.engine.diary.entries
      .map((e) => {
        const cls = e.isLegendary ? 'history-row is-legendary' : 'history-row';
        return `
          <div class="${cls}">
            <div class="history-time">${e.day}日目・${e.phaseLabel}</div>
            <div class="history-text">${this.escapeHtml(e.text)}</div>
          </div>
        `;
      })
      .join('')}</div>`;
  }

  private renderStatsView(): void {
    this.drawerTitleEl.textContent = '箱庭の生態統計';
    this.drawerSubtitleEl.textContent = `${this.engine.day}日目の環境バランス`;
    this.drawerFilterBarEl.hidden = true;

    const waterPct = Math.round(this.engine.map.waterRatio * 100);
    const mossPct = Math.round(this.engine.map.mossRatio * 100);
    const foundCount = SPECIES_LIST.filter((s) => Boolean(this.engine.discovered[s.id])).length;

    let tiny = 0, medium = 0, large = 0, special = 0;
    for (const r of this.engine.robots) {
      const sp = SPECIES_MAP.get(r.speciesId);
      if (!sp) continue;
      if (sp.tier === 'tiny') tiny++;
      else if (sp.tier === 'medium') medium++;
      else if (sp.tier === 'large') large++;
      else special++;
    }

    const relicCount = this.engine.objects.filter((o) => o.kind.startsWith('relic_')).length;
    const towerCount = this.engine.objects.filter((o) => o.kind === 'stone_tower').length;

    this.drawerBodyEl.innerHTML = `
      <div class="stats-section">
        <div class="stats-heading">現在の箱庭サマリー</div>
        <div class="stats-kv-row">
          <div class="stats-kv-cell">
            <div class="stats-kv-label">稼働ロボット総数</div>
            <div class="stats-kv-value">${this.engine.robots.length}機</div>
          </div>
          <div class="stats-kv-cell">
            <div class="stats-kv-label">水面積比率</div>
            <div class="stats-kv-value">${waterPct}%</div>
          </div>
          <div class="stats-kv-cell">
            <div class="stats-kv-label">苔・植生比率</div>
            <div class="stats-kv-value">${mossPct}%</div>
          </div>
          <div class="stats-kv-cell">
            <div class="stats-kv-label">図鑑発見数</div>
            <div class="stats-kv-value">${foundCount}/${SPECIES_LIST.length}</div>
          </div>
        </div>
      </div>

      <div class="stats-section">
        <div class="stats-heading">階層ピラミッド別の現在稼働数・構造物</div>
        <div class="stats-kv-row">
          <div class="stats-kv-cell">
            <div class="stats-kv-label">極小・群れ型</div>
            <div class="stats-kv-value">${tiny}機</div>
          </div>
          <div class="stats-kv-cell">
            <div class="stats-kv-label">中型・作業＆共生</div>
            <div class="stats-kv-value">${medium}機</div>
          </div>
          <div class="stats-kv-cell">
            <div class="stats-kv-label">大型・現象・希少</div>
            <div class="stats-kv-value">${large + special}機</div>
          </div>
          <div class="stats-kv-cell">
            <div class="stats-kv-label">石塔 / 希少結晶</div>
            <div class="stats-kv-value">${towerCount}基 / ${relicCount}個</div>
          </div>
        </div>
      </div>

      <div class="stats-section">
        <div class="stats-heading">日次個体数推移グラフ</div>
        <canvas class="ecology-chart-canvas" id="ecology-chart-canvas" width="600" height="190"></canvas>
        <div class="chart-legend">
          <span><i class="legend-swatch" style="background:#ffffff"></i>極小・群れ型</span>
          <span><i class="legend-swatch" style="background:#ffd166"></i>中型・作業型</span>
          <span><i class="legend-swatch" style="background:#f2645a"></i>大型・希少種</span>
          <span><i class="legend-swatch" style="background:#62b6cb"></i>水面積 (%)</span>
        </div>
      </div>
    `;

    const chartCanvas = this.drawerBodyEl.querySelector<HTMLCanvasElement>('#ecology-chart-canvas');
    if (chartCanvas) {
      this.drawEcologyChart(chartCanvas);
    }
  }

  private drawEcologyChart(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle horizontal guide lines
    ctx.strokeStyle = '#1f2933';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const y = Math.round((h / 4) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(w - 12, y);
      ctx.stroke();
    }

    const data = this.engine.history;
    if (data.length === 0) return;

    const maxVal = Math.max(45, ...data.map((d) => Math.max(d.tiny, d.medium, d.waterPct)));
    const plotW = w - 48;
    const plotH = h - 28;

    const plotLine = (selector: (d: (typeof data)[number]) => number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      data.forEach((pt, idx) => {
        const x = 34 + (data.length === 1 ? plotW / 2 : (idx / (data.length - 1)) * plotW);
        const y = 14 + plotH * (1 - selector(pt) / maxVal);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      if (data.length === 1) {
        const y = 14 + plotH * (1 - selector(data[0]) / maxVal);
        ctx.fillStyle = color;
        ctx.fillRect(34 + plotW / 2 - 2, y - 2, 4, 4);
      }
    };

    plotLine((d) => d.waterPct, '#62b6cb');
    plotLine((d) => d.tiny, '#ffffff');
    plotLine((d) => d.medium, '#ffd166');
    plotLine((d) => d.large + d.special, '#f2645a');

    ctx.fillStyle = '#687786';
    ctx.font = '10px monospace';
    ctx.fillText(`${maxVal}`, 6, 18);
    ctx.fillText('0', 16, h - 10);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
