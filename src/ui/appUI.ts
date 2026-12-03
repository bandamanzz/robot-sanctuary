import { getRobotFrameMetrics, getSilhouetteCanvas, type LoadedAssets } from '../assets/assetLoader';
import { SPECIES_LIST, SPECIES_MAP, TIER_LABELS } from '../robots/registry';
import type { SanctuaryCanvasRenderer } from '../renderer/canvasRenderer';
import type { EcosystemEngine } from '../simulation/ecosystemEngine';
import { EGG_META, getEggStageLabel } from '../simulation/eggSystem';
import { getEcologicalRoleLabel, PREDATOR_PROFILES } from '../simulation/predationSystem';
import type { DrawerMode, FacilityKind, SpeciesTier, ToolMode } from '../types/simulation';
import {
  COLLECTION_MILESTONES,
  getLegendaryConditionChecks,
  RELIC_DEFINITIONS,
} from '../world/collectionRewards';
import { FACILITY_LIST, FACILITY_MAP } from '../world/facilities';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../world/sanctuaryMap';
import { TIME_PHASE_LABELS, WEATHER_LABELS } from '../world/weatherAndTime';

interface ActivePointer {
  x: number;
  y: number;
  pointerType: string;
}

export class SanctuaryUI {
  private engine: EcosystemEngine;
  private renderer: SanctuaryCanvasRenderer;
  private assets: LoadedAssets;

  public activeTool: ToolMode = 'observe';
  private selectedFacilityKind: FacilityKind = 'solar_pylon';
  private activeDrawer: DrawerMode = 'none';
  private dexFilter: 'all' | 'unfound' | SpeciesTier = 'all';
  private feedbackCueText: string | null = null;
  private feedbackCueTimer = 0;

  // DOM Elements
  private dayPhaseEl!: HTMLElement;
  private weatherEl!: HTMLElement;
  private diaryLinesEl!: HTMLElement;
  private diarySummaryEl!: HTMLElement;
  private audioButtons: HTMLButtonElement[] = [];
  private toolCueEl!: HTMLElement;
  private eventBannerEl!: HTMLElement;
  private eventBannerTagEl!: HTMLElement;
  private eventBannerTitleEl!: HTMLElement;
  private eventBannerSubEl!: HTMLElement;
  private legendaryLivePillEl!: HTMLButtonElement;
  private viewportEl!: HTMLElement;
  private zoomResetBtn!: HTMLButtonElement;
  private minimapCanvasEl!: HTMLCanvasElement;
  private facilityPickerBarEl!: HTMLElement;

  private trackerPanelEl!: HTMLElement;
  private trackerCodeEl!: HTMLElement;
  private trackerNameEl!: HTMLElement;
  private trackerLabel1El!: HTMLElement;
  private trackerStatusEl!: HTMLElement;
  private trackerLabel2El!: HTMLElement;
  private trackerDetail2El!: HTMLElement;
  private trackerRow3El!: HTMLElement;
  private trackerSynergyEl!: HTMLElement;
  private trackerFacilityActionsEl!: HTMLElement;
  private trackerEggActionsEl!: HTMLElement;

  private drawerBackdropEl!: HTMLElement;
  private drawerTitleEl!: HTMLElement;
  private drawerSubtitleEl!: HTMLElement;
  private drawerFilterBarEl!: HTMLElement;
  private drawerBodyEl!: HTMLElement;
  private confirmModalEl!: HTMLElement;

  private speedButtons = new Map<number, HTMLButtonElement[]>();
  private toolButtons = new Map<ToolMode, HTMLButtonElement[]>();
  private drawerButtons = new Map<DrawerMode, HTMLButtonElement[]>();
  private facilityPickButtons = new Map<FacilityKind, HTMLButtonElement>();
  private dexCanvases: Array<{ canvas: HTMLCanvasElement; speciesId: string; discovered: boolean }> = [];
  private dexAnimFrame = 0;
  private dexAnimTimer = 0;
  private uiRefreshTimer = 0;
  private minimapRefreshTimer = 0;
  private minimapDragging = false;
  private lastBannerId = -1;

  // Multi-touch & pointer gesture state (1-finger pan + 2-finger pinch-to-zoom + tap)
  private activePointers = new Map<number, ActivePointer>();
  private dragMoved = false;
  private gestureHadMultiTouch = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartX = 0;
  private camStartY = 0;
  private pinchStartDist = 0;
  private pinchStartZoom = 2;

  constructor(
    root: HTMLElement,
    engine: EcosystemEngine,
    rendererOpt: { createRenderer: (canvas: HTMLCanvasElement) => SanctuaryCanvasRenderer },
    assets: LoadedAssets
  ) {
    this.engine = engine;
    this.assets = assets;

    this.buildDOM(root);
    const canvas = root.querySelector<HTMLCanvasElement>('#sanctuary-canvas')!;
    this.renderer = rendererOpt.createRenderer(canvas);

    this.bindEvents(canvas);
    this.refreshDiaryStrip();
    this.refreshTopStatus();
    this.syncControlStates();
    this.refreshEventBanner();
    this.renderer.renderMinimap(this.minimapCanvasEl, this.engine);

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

    this.engine.onEventBannerUpdated = () => {
      this.refreshTopStatus();
      this.refreshEventBanner();
    };
  }

  public get canvasRenderer(): SanctuaryCanvasRenderer {
    return this.renderer;
  }

  private buildDOM(root: HTMLElement): void {
    root.innerHTML = `
      <header class="top-bar" id="top-bar">
        <div class="brand-cluster">
          <h1 class="app-title"><span class="title-full">遺跡箱庭の観察日記</span><span class="title-compact">遺跡箱庭</span></h1>
          <div class="world-status">
            <span id="status-day-phase" class="mono-num">1日目・昼下がり</span>
            <span class="status-sep">/</span>
            <button id="status-weather" class="weather-label" type="button" title="タップで現在の気象・現象の詳細を表示">穏やかな晴天</button>
          </div>
        </div>

        <div class="controls-cluster">
          <div class="btn-group" role="group" aria-label="時間速度">
            <button id="speed-0" class="bar-btn mono-num" data-speed="0" title="一時停止">||</button>
            <button id="speed-1" class="bar-btn mono-num is-active" data-speed="1" title="等倍速">1x</button>
            <button id="speed-2" class="bar-btn mono-num" data-speed="2" title="2倍速">2x</button>
            <button id="speed-5" class="bar-btn mono-num" data-speed="5" title="5倍速">5x</button>
          </div>

          <div class="btn-group desktop-only-group" role="group" aria-label="介入ツール">
            <button id="tool-observe" class="bar-btn is-active" data-tool="observe">観察</button>
            <button id="tool-sluice" class="bar-btn" data-tool="sluice">水門</button>
            <button id="tool-crystal" class="bar-btn" data-tool="crystal">結晶投下</button>
            <button id="tool-part" class="bar-btn" data-tool="part">パーツ配置</button>
            <button id="tool-facility" class="bar-btn" data-tool="facility">施設設置</button>
          </div>

          <div class="btn-group" role="group" aria-label="環境音">
            <button id="btn-audio" class="bar-btn" data-audio-toggle="1" title="Web Audio 環境音の切替">
              <span class="label-desktop">環境音 OFF</span>
              <span class="label-mobile">音OFF</span>
            </button>
          </div>

          <div class="btn-group desktop-only-group" role="group" aria-label="記録と統計">
            <button id="btn-dex" class="bar-btn" data-drawer="encyclopedia">図鑑 <span class="mono-num dex-count-badge">0/0</span></button>
            <button id="btn-diary" class="bar-btn" data-drawer="diary">日記履歴</button>
            <button id="btn-stats" class="bar-btn" data-drawer="stats">統計</button>
            <button id="btn-reset" class="bar-btn danger-btn" data-reset-trigger="1" title="箱庭の初期化">初期化</button>
          </div>
        </div>
      </header>

      <main class="viewport-stage" id="viewport-stage">
        <canvas id="sanctuary-canvas"></canvas>

        <div class="tool-cue" id="tool-cue" hidden></div>

        <div class="event-banner" id="event-banner" role="status" aria-live="polite" hidden>
          <div class="event-banner-head">
            <span class="event-banner-tag" id="event-banner-tag">気象現象</span>
            <span class="event-banner-title" id="event-banner-title">磁気嵐</span>
          </div>
          <div class="event-banner-sub" id="event-banner-sub">稲光と磁気放電が遺跡に落ち、全機体のアンテナが火花を上げて共鳴する</div>
        </div>

        <button class="legendary-live-pill" id="legendary-live-pill" type="button" hidden>
          ★ 希少種滞在中：星読み観測機（追尾）
        </button>

        <aside class="tracker-panel" id="tracker-panel" hidden>
          <div class="tracker-head">
            <div class="tracker-title-wrap">
              <span class="tracker-code" id="tracker-code">ANT-01</span>
              <span class="tracker-name" id="tracker-name">行進アリ機</span>
            </div>
            <button class="tracker-close" id="tracker-close" aria-label="選択を解除" title="選択を解除">×</button>
          </div>
          <div class="tracker-rows">
            <span class="tracker-label" id="tracker-label-1">様子</span>
            <span class="tracker-val" id="tracker-status">巡回中</span>
            <span class="tracker-label" id="tracker-label-2">電力 / 稼働</span>
            <span class="tracker-val mono-num" id="tracker-detail-2">88% / 0.4日</span>
          </div>
          <div class="tracker-synergy-note" id="tracker-row-3" hidden>
            <span id="tracker-synergy"></span>
          </div>
          <div class="tracker-facility-actions" id="tracker-facility-actions" hidden>
            <button class="bar-btn danger-btn tracker-dismantle-btn" id="tracker-remove-facility">この施設を撤去</button>
          </div>
          <div class="tracker-egg-actions" id="tracker-egg-actions" hidden>
            <button class="bar-btn tracker-warm-btn" id="tracker-warm-egg">そっと温める (+26%)</button>
          </div>
        </aside>

        <div class="sluice-floating-bar mini-hud-box" id="sluice-quick-bar" hidden>
          <button class="bar-btn sluice-pill-btn" id="quick-gate-0">北水門</button>
          <button class="bar-btn sluice-pill-btn" id="quick-gate-1">西水門</button>
          <button class="bar-btn sluice-pill-btn" id="quick-gate-2">東水門</button>
        </div>

        <div class="facility-picker-bar mini-hud-box" id="facility-picker-bar" hidden>
          ${FACILITY_LIST.map(
            (def) => `
              <button class="bar-btn facility-pick-btn" id="fac-pick-${def.kind}" data-fac-kind="${def.kind}" title="${this.escapeHtml(def.name)}：${this.escapeHtml(def.roleSummary)}">
                <canvas class="facility-pick-icon" data-fac-icon="${def.kind}" width="32" height="32"></canvas>
                <span class="facility-pick-meta">
                  <span class="facility-pick-name">${this.escapeHtml(def.shortName)}</span>
                  <span class="facility-pick-count mono-num" data-fac-count="${def.kind}">0/${this.engine.maxPerFacilityKind}</span>
                </span>
              </button>
            `
          ).join('')}
        </div>

        <div class="canvas-corner-controls">
          <div class="minimap-card mini-hud-box" id="minimap-card" title="タップ・ドラッグで広大な箱庭の好きな場所へ視点を移動">
            <canvas id="minimap-canvas" class="minimap-canvas" width="144" height="96"></canvas>
            <span class="minimap-label mono-num">MAP 96×64</span>
          </div>
          <div class="mini-hud-box zoom-hud-box">
            <button class="bar-btn mono-num zoom-btn" id="zoom-out" aria-label="縮小" title="縮小">−</button>
            <button class="bar-btn mono-num zoom-btn" id="zoom-reset" title="標準表示へ戻す">2x</button>
            <button class="bar-btn mono-num zoom-btn" id="zoom-in" aria-label="拡大" title="拡大">＋</button>
          </div>
        </div>
      </main>

      <footer class="diary-strip" id="diary-strip" title="タップで観察日記の全履歴を表示">
        <div class="diary-latest-list" id="diary-latest-list"></div>
        <div class="diary-meta-right mono-num" id="diary-summary-meta"></div>
      </footer>

      <nav class="mobile-dock" id="mobile-dock" aria-label="スマホ操作バー">
        <button class="dock-btn is-active" data-tool="observe">観察</button>
        <button class="dock-btn" data-tool="sluice">水門</button>
        <button class="dock-btn" data-tool="crystal">結晶</button>
        <button class="dock-btn" data-tool="part">パーツ</button>
        <button class="dock-btn" data-tool="facility">施設</button>
        <button class="dock-btn" data-drawer="encyclopedia">図鑑<span class="dock-sub mono-num dex-count-badge">0/0</span></button>
        <button class="dock-btn" data-drawer="diary">日記</button>
        <button class="dock-btn" data-drawer="stats">統計</button>
      </nav>

      <div class="drawer-backdrop" id="drawer-backdrop" hidden>
        <section class="drawer-sheet" role="dialog" aria-modal="true">
          <div class="drawer-header">
            <div class="drawer-title-group">
              <h2 class="drawer-title" id="drawer-title">発見図鑑</h2>
              <span class="drawer-subtitle" id="drawer-subtitle"></span>
            </div>
            <button class="bar-btn drawer-close-btn" id="drawer-close">閉じる</button>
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
              <button class="bar-btn confirm-action-btn" id="confirm-cancel">キャンセル</button>
              <button class="bar-btn danger-btn confirm-action-btn" id="confirm-accept">初期化する</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.dayPhaseEl = root.querySelector('#status-day-phase')!;
    this.weatherEl = root.querySelector('#status-weather')!;
    this.diaryLinesEl = root.querySelector('#diary-latest-list')!;
    this.diarySummaryEl = root.querySelector('#diary-summary-meta')!;
    this.audioButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-audio-toggle]'));
    this.toolCueEl = root.querySelector('#tool-cue')!;
    this.eventBannerEl = root.querySelector('#event-banner')!;
    this.eventBannerTagEl = root.querySelector('#event-banner-tag')!;
    this.eventBannerTitleEl = root.querySelector('#event-banner-title')!;
    this.eventBannerSubEl = root.querySelector('#event-banner-sub')!;
    this.legendaryLivePillEl = root.querySelector<HTMLButtonElement>('#legendary-live-pill')!;
    this.viewportEl = root.querySelector('#viewport-stage')!;
    this.zoomResetBtn = root.querySelector<HTMLButtonElement>('#zoom-reset')!;
    this.minimapCanvasEl = root.querySelector<HTMLCanvasElement>('#minimap-canvas')!;
    this.facilityPickerBarEl = root.querySelector('#facility-picker-bar')!;

    this.trackerPanelEl = root.querySelector('#tracker-panel')!;
    this.trackerCodeEl = root.querySelector('#tracker-code')!;
    this.trackerNameEl = root.querySelector('#tracker-name')!;
    this.trackerLabel1El = root.querySelector('#tracker-label-1')!;
    this.trackerStatusEl = root.querySelector('#tracker-status')!;
    this.trackerLabel2El = root.querySelector('#tracker-label-2')!;
    this.trackerDetail2El = root.querySelector('#tracker-detail-2')!;
    this.trackerRow3El = root.querySelector('#tracker-row-3')!;
    this.trackerSynergyEl = root.querySelector('#tracker-synergy')!;
    this.trackerFacilityActionsEl = root.querySelector('#tracker-facility-actions')!;
    this.trackerEggActionsEl = root.querySelector('#tracker-egg-actions')!;

    this.drawerBackdropEl = root.querySelector('#drawer-backdrop')!;
    this.drawerTitleEl = root.querySelector('#drawer-title')!;
    this.drawerSubtitleEl = root.querySelector('#drawer-subtitle')!;
    this.drawerFilterBarEl = root.querySelector('#drawer-filter-bar')!;
    this.drawerBodyEl = root.querySelector('#drawer-body')!;
    this.confirmModalEl = root.querySelector('#confirm-modal')!;

    for (const spd of [0, 1, 2, 5]) {
      this.speedButtons.set(spd, Array.from(root.querySelectorAll<HTMLButtonElement>(`[data-speed="${spd}"]`)));
    }
    for (const tool of ['observe', 'sluice', 'crystal', 'part', 'facility'] as ToolMode[]) {
      this.toolButtons.set(tool, Array.from(root.querySelectorAll<HTMLButtonElement>(`[data-tool="${tool}"]`)));
    }
    for (const drw of ['encyclopedia', 'diary', 'stats'] as DrawerMode[]) {
      this.drawerButtons.set(drw, Array.from(root.querySelectorAll<HTMLButtonElement>(`[data-drawer="${drw}"]`)));
    }
    for (const def of FACILITY_LIST) {
      const btn = root.querySelector<HTMLButtonElement>(`#fac-pick-${def.kind}`);
      if (btn) this.facilityPickButtons.set(def.kind, btn);
    }
    this.paintFacilityIcons(root);
  }

  private paintFacilityIcons(scope: ParentNode): void {
    const img = this.assets.facilities;
    scope.querySelectorAll<HTMLCanvasElement>('[data-fac-icon]').forEach((canvas) => {
      const kind = canvas.dataset.facIcon as FacilityKind;
      const def = FACILITY_MAP.get(kind);
      if (!def) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const sx = def.spriteIndex * 2 * 32;
      ctx.drawImage(img, sx, 0, 32, 32, 0, 0, canvas.width, canvas.height);
    });
  }

  private updateZoomLabel(): void {
    this.zoomResetBtn.textContent = this.renderer.displayZoomLabel;
  }

  private bindEvents(canvas: HTMLCanvasElement): void {
    // Tapping current weather status shows a crisp explanation banner of the active phenomenon
    this.weatherEl.addEventListener('click', () => {
      this.engine.showWeatherBanner(this.engine.weather);
      this.refreshEventBanner();
    });

    // Tapping the live legendary pill jumps straight to & tracks the visiting True Legendary!
    this.legendaryLivePillEl.addEventListener('click', () => {
      const actives = this.engine.getActiveLegendaryBots();
      if (actives.length === 0) return;
      const curIdx = actives.findIndex((b) => b.id === this.engine.trackedRobotId);
      const nextBot = actives[(curIdx + 1) % actives.length];
      this.activeTool = 'observe';
      this.engine.trackedRobotId = nextBot.id;
      this.engine.selectedFacilityId = null;
      this.engine.selectedEggId = null;
      this.renderer.focusWorldPoint(nextBot.x, nextBot.y);
      this.syncControlStates();
      this.updateTrackerHUD();
    });

    // Interactive Corner Mini-Map: click or drag anywhere to jump camera across 1536x1024 world!
    const jumpFromMinimap = (clientX: number, clientY: number) => {
      const rect = this.minimapCanvasEl.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return;
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      this.engine.trackedRobotId = null;
      this.renderer.focusWorldPoint(nx * WORLD_WIDTH, ny * WORLD_HEIGHT);
      this.renderer.renderMinimap(this.minimapCanvasEl, this.engine);
    };
    this.minimapCanvasEl.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      this.minimapDragging = true;
      try {
        this.minimapCanvasEl.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore synthetic events
      }
      jumpFromMinimap(ev.clientX, ev.clientY);
    });
    this.minimapCanvasEl.addEventListener('pointermove', (ev) => {
      if (!this.minimapDragging) return;
      ev.stopPropagation();
      jumpFromMinimap(ev.clientX, ev.clientY);
    });
    const endMiniDrag = () => {
      this.minimapDragging = false;
    };
    this.minimapCanvasEl.addEventListener('pointerup', endMiniDrag);
    this.minimapCanvasEl.addEventListener('pointercancel', endMiniDrag);

    // Speed buttons
    for (const [spd, btns] of this.speedButtons.entries()) {
      for (const btn of btns) {
        btn.addEventListener('click', () => {
          this.engine.speedMultiplier = spd as 0 | 1 | 2 | 5;
          this.syncControlStates();
        });
      }
    }

    // Tool buttons (both desktop top-bar & mobile thumb dock)
    for (const [tool, btns] of this.toolButtons.entries()) {
      for (const btn of btns) {
        btn.addEventListener('click', () => {
          this.activeTool = tool;
          this.feedbackCueText = null;
          this.feedbackCueTimer = 0;
          if (this.activeDrawer !== 'none') {
            this.toggleDrawer('none');
          }
          this.syncControlStates();
        });
      }
    }

    // Facility picker buttons
    for (const [kind, btn] of this.facilityPickButtons.entries()) {
      btn.addEventListener('click', () => {
        this.selectedFacilityKind = kind;
        this.feedbackCueText = null;
        this.feedbackCueTimer = 0;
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
    for (const btn of this.audioButtons) {
      btn.addEventListener('click', () => {
        const on = this.engine.audio.toggle();
        for (const b of this.audioButtons) {
          const desk = b.querySelector('.label-desktop');
          const mob = b.querySelector('.label-mobile');
          if (desk) desk.textContent = on ? '環境音 ON' : '環境音 OFF';
          if (mob) mob.textContent = on ? '音ON' : '音OFF';
          b.classList.toggle('is-audio-on', on);
        }
      });
    }

    // Drawers (both desktop & mobile dock)
    for (const [drw, btns] of this.drawerButtons.entries()) {
      for (const btn of btns) {
        btn.addEventListener('click', () => this.toggleDrawer(drw));
      }
    }

    // Tapping the bottom diary strip opens Diary History cleanly
    document.querySelector('#diary-strip')?.addEventListener('click', () => {
      this.toggleDrawer('diary');
    });

    document.querySelector('#drawer-close')?.addEventListener('click', () => this.toggleDrawer('none'));
    this.drawerBackdropEl.addEventListener('click', (ev) => {
      if (ev.target === this.drawerBackdropEl) this.toggleDrawer('none');
    });

    // Reset confirmation
    document.querySelectorAll('[data-reset-trigger]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.confirmModalEl.hidden = false;
      });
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
      this.updateTrackerHUD();
      if (this.activeDrawer !== 'none') {
        this.renderDrawerContent();
      }
    });

    // Tracker close, facility dismantle & egg warm button
    document.querySelector('#tracker-close')?.addEventListener('click', () => {
      this.engine.trackedRobotId = null;
      this.engine.selectedFacilityId = null;
      this.engine.selectedEggId = null;
      this.trackerPanelEl.hidden = true;
    });
    document.querySelector('#tracker-remove-facility')?.addEventListener('click', () => {
      if (this.engine.selectedFacilityId) {
        this.engine.playerRemoveFacility(this.engine.selectedFacilityId);
        this.syncControlStates();
        this.refreshTopStatus();
        this.updateTrackerHUD();
      }
    });
    document.querySelector('#tracker-warm-egg')?.addEventListener('click', () => {
      if (this.engine.selectedEggId) {
        const res = this.engine.playerWarmEgg(this.engine.selectedEggId);
        if (res.message) {
          this.showFeedbackCue(res.message);
        }
        this.refreshTopStatus();
        this.updateTrackerHUD();
      }
    });

    // Zoom controls
    document.querySelector('#zoom-in')?.addEventListener('click', () => {
      this.renderer.stepZoom(1);
      this.updateZoomLabel();
    });
    document.querySelector('#zoom-out')?.addEventListener('click', () => {
      this.renderer.stepZoom(-1);
      this.updateZoomLabel();
    });
    this.zoomResetBtn.addEventListener('click', () => {
      this.renderer.resetView();
      this.engine.trackedRobotId = null;
      this.updateZoomLabel();
    });

    // Desktop trackpad / mouse wheel zoom anchored at cursor
    canvas.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        const dir = ev.deltaY < 0 ? 1 : -1;
        this.renderer.stepZoom(dir, ev.clientX, ev.clientY);
        this.updateZoomLabel();
      },
      { passive: false }
    );

    // Unified Multi-Touch (1-finger pan, 2-finger pinch-zoom, forgiving touch tap) + Mouse support
    canvas.addEventListener('pointerdown', (ev) => {
      this.activePointers.set(ev.pointerId, {
        x: ev.clientX,
        y: ev.clientY,
        pointerType: ev.pointerType,
      });
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore synthetic events without active pointerId
      }

      if (this.activePointers.size === 1) {
        this.dragMoved = false;
        this.gestureHadMultiTouch = false;
        this.dragStartX = ev.clientX;
        this.dragStartY = ev.clientY;
        this.camStartX = this.renderer.camX;
        this.camStartY = this.renderer.camY;
      } else if (this.activePointers.size === 2) {
        this.gestureHadMultiTouch = true;
        this.dragMoved = true;
        const pts = Array.from(this.activePointers.values());
        this.pinchStartDist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        this.pinchStartZoom = this.renderer.zoom;
      }
    });

    canvas.addEventListener('pointermove', (ev) => {
      const stored = this.activePointers.get(ev.pointerId);
      if (!stored) return;
      stored.x = ev.clientX;
      stored.y = ev.clientY;

      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const curDist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const ratio = curDist / this.pinchStartDist;
        const targetZoom = Math.round(this.pinchStartZoom * ratio);
        this.engine.trackedRobotId = null;
        this.renderer.setPhysicalZoomAt(targetZoom, midX, midY);
        this.updateZoomLabel();
        return;
      }

      if (this.activePointers.size === 1 && !this.gestureHadMultiTouch) {
        const dx = ev.clientX - this.dragStartX;
        const dy = ev.clientY - this.dragStartY;
        // Touchscreens naturally roll 6-10px on tap; use 12px threshold for touch, 5px for mouse
        const moveThreshold = ev.pointerType === 'touch' ? 12 : 5;
        if (Math.hypot(dx, dy) > moveThreshold) {
          this.dragMoved = true;
          this.engine.trackedRobotId = null;
          const rect = canvas.getBoundingClientRect();
          const scaleX = canvas.width / Math.max(1, rect.width);
          const scaleY = canvas.height / Math.max(1, rect.height);
          this.renderer.camX = this.camStartX - (dx * scaleX) / this.renderer.zoom;
          this.renderer.camY = this.camStartY - (dy * scaleY) / this.renderer.zoom;
          this.renderer.clampCamera();
        }
      }
    });

    const finishPointer = (ev: PointerEvent, isCancel: boolean) => {
      const wasActive = this.activePointers.has(ev.pointerId);
      this.activePointers.delete(ev.pointerId);

      if (
        wasActive &&
        !isCancel &&
        this.activePointers.size === 0 &&
        !this.dragMoved &&
        !this.gestureHadMultiTouch
      ) {
        this.handleCanvasTap(ev.clientX, ev.clientY, ev.pointerType === 'touch');
      }

      // If transitioning from 2 fingers down to 1 finger, re-anchor single-finger pan smoothly
      if (this.activePointers.size === 1) {
        const remaining = Array.from(this.activePointers.values())[0];
        this.dragStartX = remaining.x;
        this.dragStartY = remaining.y;
        this.camStartX = this.renderer.camX;
        this.camStartY = this.renderer.camY;
      }
    };

    canvas.addEventListener('pointerup', (ev) => finishPointer(ev, false));
    canvas.addEventListener('pointercancel', (ev) => finishPointer(ev, true));

    window.addEventListener('resize', () => {
      this.renderer.resizeToContainer();
      this.updateZoomLabel();
    });
    window.addEventListener('orientationchange', () => {
      setTimeout(() => {
        this.renderer.resizeToContainer();
        this.updateZoomLabel();
      }, 120);
    });
    this.updateZoomLabel();
  }

  private handleCanvasTap(clientX: number, clientY: number, isTouch: boolean): void {
    const world = this.renderer.screenToWorld(clientX, clientY);
    const touchWorldR = isTouch ? Math.max(22, this.renderer.cssRadiusToWorld(24)) : 16;
    const facHitR = isTouch ? Math.max(24, this.renderer.cssRadiusToWorld(26)) : 20;
    const sluiceHitR = isTouch ? Math.max(36, this.renderer.cssRadiusToWorld(28)) : 34;

    if (this.activeTool === 'sluice') {
      this.engine.playerToggleSluiceAt(world.x, world.y, sluiceHitR);
      this.syncControlStates();
      this.refreshTopStatus();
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

    if (this.activeTool === 'facility') {
      const existing = this.engine.findFacilityAtPixel(world.x, world.y, facHitR);
      if (existing) {
        const def = FACILITY_MAP.get(existing.kind);
        this.engine.playerRemoveFacility(existing.id);
        this.showFeedbackCue(`『${def ? def.name : '施設'}』を撤去しました`);
        this.syncControlStates();
        this.refreshTopStatus();
        this.updateTrackerHUD();
        return;
      }
      const res = this.engine.playerPlaceFacility(this.selectedFacilityKind, world.x, world.y);
      if (!res.ok && res.reason) {
        this.showFeedbackCue(res.reason);
      } else if (res.ok && res.facility) {
        const def = FACILITY_MAP.get(res.facility.kind);
        this.engine.trackedRobotId = null;
        this.engine.selectedEggId = null;
        this.engine.selectedFacilityId = res.facility.id;
        this.showFeedbackCue(`『${def ? def.name : '施設'}』を設置しました（既存施設タップで撤去）`);
        this.updateTrackerHUD();
      }
      this.syncControlStates();
      this.refreshTopStatus();
      return;
    }

    // Observe mode: tap robot to follow, or egg/facility to inspect, or sluice/core to interact!
    const bot = this.engine.findRobotAtPixel(world.x, world.y, touchWorldR);
    if (bot) {
      this.engine.trackedRobotId = bot.id;
      this.engine.selectedFacilityId = null;
      this.engine.selectedEggId = null;
      this.updateTrackerHUD();
      return;
    }

    const egg = this.engine.findEggAtPixel(world.x, world.y, facHitR);
    if (egg) {
      this.engine.trackedRobotId = null;
      this.engine.selectedFacilityId = null;
      this.engine.selectedEggId = egg.id;
      this.updateTrackerHUD();
      return;
    }

    const fac = this.engine.findFacilityAtPixel(world.x, world.y, facHitR);
    if (fac) {
      this.engine.trackedRobotId = null;
      this.engine.selectedEggId = null;
      this.engine.selectedFacilityId = fac.id;
      this.updateTrackerHUD();
      return;
    }

    if (this.engine.playerToggleSluiceAt(world.x, world.y, sluiceHitR)) {
      this.syncControlStates();
      this.refreshTopStatus();
      return;
    }

    if (this.engine.playerInvokeAncientCoreAt(world.x, world.y, touchWorldR)) {
      this.refreshTopStatus();
      return;
    }

    this.engine.trackedRobotId = null;
    this.engine.selectedFacilityId = null;
    this.engine.selectedEggId = null;
    this.trackerPanelEl.hidden = true;
  }

  private showFeedbackCue(text: string): void {
    this.feedbackCueText = text;
    this.feedbackCueTimer = 3.2;
    this.updateToolCue();
  }

  private updateToolCue(): void {
    if (this.feedbackCueText) {
      this.toolCueEl.hidden = false;
      this.toolCueEl.textContent = this.feedbackCueText;
      this.toolCueEl.classList.add('is-feedback');
      this.toolCueEl.classList.toggle('is-facility-cue', this.activeTool === 'facility');
      return;
    }
    this.toolCueEl.classList.remove('is-feedback');
    this.toolCueEl.classList.toggle('is-facility-cue', this.activeTool === 'facility');

    if (this.activeTool === 'observe') {
      this.toolCueEl.hidden = true;
    } else if (this.activeTool === 'sluice') {
      this.toolCueEl.hidden = false;
      this.toolCueEl.textContent = '水門（または下の北・西・東水門ボタン）をタップして水位を調整';
    } else if (this.activeTool === 'crystal') {
      this.toolCueEl.hidden = false;
      this.toolCueEl.textContent = '箱庭をタップして光のエネルギー結晶を投下';
    } else if (this.activeTool === 'part') {
      this.toolCueEl.hidden = false;
      this.toolCueEl.textContent = '石畳や苔をタップして古代パーツを配置';
    } else if (this.activeTool === 'facility') {
      const def = FACILITY_MAP.get(this.selectedFacilityKind);
      this.toolCueEl.hidden = false;
      if (def) {
        this.toolCueEl.textContent = `【${def.name}】${def.roleSummary}（連携：${def.synergyText}）｜地面で設置・施設タップで撤去 (${this.engine.facilities.length}/${this.engine.maxTotalFacilities})`;
      }
    }
  }

  private syncControlStates(): void {
    for (const [spd, btns] of this.speedButtons.entries()) {
      for (const btn of btns) {
        btn.classList.toggle('is-active', this.engine.speedMultiplier === spd);
      }
    }
    for (const [tool, btns] of this.toolButtons.entries()) {
      for (const btn of btns) {
        btn.classList.toggle('is-active', this.activeTool === tool && this.activeDrawer === 'none');
      }
    }
    for (const [drw, btns] of this.drawerButtons.entries()) {
      for (const btn of btns) {
        btn.classList.toggle('is-active', this.activeDrawer === drw);
      }
    }

    this.viewportEl.classList.toggle('tool-action', this.activeTool !== 'observe');
    this.viewportEl.classList.toggle('has-facility-picker', this.activeTool === 'facility');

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

    const maxPerKind = this.engine.maxPerFacilityKind;
    this.facilityPickerBarEl.hidden = this.activeTool !== 'facility';
    for (const def of FACILITY_LIST) {
      const btn = this.facilityPickButtons.get(def.kind);
      if (!btn) continue;
      btn.classList.toggle('is-active', this.selectedFacilityKind === def.kind);
      const count = this.engine.facilities.filter((f) => f.kind === def.kind).length;
      const badge = btn.querySelector<HTMLElement>(`[data-fac-count="${def.kind}"]`);
      if (badge) {
        badge.textContent = `${count}/${maxPerKind}`;
        badge.classList.toggle('is-built', count > 0);
      }
    }

    this.updateToolCue();
    this.updateTrackerHUD();
    this.refreshEventBanner();
    this.refreshLegendaryLivePill();
    this.syncDexButtonCount();
  }

  private refreshEventBanner(): void {
    const banner = this.engine.activeEventBanner;
    // Keep facility placement cue completely unobstructed
    if (!banner || this.activeTool === 'facility') {
      this.eventBannerEl.hidden = true;
      return;
    }

    this.eventBannerEl.hidden = false;
    this.eventBannerEl.classList.toggle('is-offset-down', !this.toolCueEl.hidden);
    this.eventBannerEl.classList.toggle('is-legendary', banner.kind === 'legendary' || banner.kind === 'milestone');

    if (this.lastBannerId !== banner.id) {
      this.lastBannerId = banner.id;
      this.eventBannerEl.style.setProperty('--event-accent', banner.accent);
      this.eventBannerTagEl.textContent = banner.tag;
      this.eventBannerTitleEl.textContent = banner.title;
      this.eventBannerSubEl.textContent = banner.subtitle;
    }

    // Gentle fade-in (0.25s) and fade-out (0.85s)
    const remain = banner.duration - banner.elapsed;
    let opacity = 1;
    if (banner.elapsed < 0.25) {
      opacity = Math.max(0, banner.elapsed / 0.25);
    } else if (remain < 0.85) {
      opacity = Math.max(0, remain / 0.85);
    }
    this.eventBannerEl.style.opacity = opacity.toFixed(3);
  }

  private refreshLegendaryLivePill(): void {
    const actives = this.engine.getActiveLegendaryBots();
    if (actives.length === 0 || this.activeTool === 'facility') {
      this.legendaryLivePillEl.hidden = true;
      return;
    }
    const primary = actives[0];
    const sp = SPECIES_MAP.get(primary.speciesId);
    const name = sp ? sp.name : primary.speciesId;
    const extra = actives.length > 1 ? ` 他${actives.length - 1}体` : '';
    this.legendaryLivePillEl.hidden = false;
    this.legendaryLivePillEl.textContent = `★ 希少種滞在中：${name}${extra}（タップで追尾）`;
  }

  private syncDexButtonCount(): void {
    const total = SPECIES_LIST.length;
    const found = SPECIES_LIST.filter((s) => Boolean(this.engine.discovered[s.id])).length;
    document.querySelectorAll('.dex-count-badge').forEach((el) => {
      el.textContent = `${found}/${total}`;
    });
  }

  public tickUI(realDt: number): void {
    if (this.feedbackCueTimer > 0) {
      this.feedbackCueTimer -= realDt;
      if (this.feedbackCueTimer <= 0) {
        this.feedbackCueTimer = 0;
        this.feedbackCueText = null;
        this.updateToolCue();
      }
    }

    if (this.engine.activeEventBanner || !this.eventBannerEl.hidden) {
      this.refreshEventBanner();
    }

    this.minimapRefreshTimer += realDt;
    if (this.minimapRefreshTimer >= 0.14) {
      this.minimapRefreshTimer = 0;
      this.renderer.renderMinimap(this.minimapCanvasEl, this.engine);
    }

    this.uiRefreshTimer += realDt;
    if (this.uiRefreshTimer >= 0.35) {
      this.uiRefreshTimer = 0;
      this.refreshTopStatus();
      this.updateTrackerHUD();
      this.refreshLegendaryLivePill();
    }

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
    this.diarySummaryEl.textContent = `稼働 ${this.engine.robots.length}機 | 卵 ${this.engine.eggs.length}個 | 施設 ${this.engine.facilities.length}/${this.engine.maxTotalFacilities} | 水面積 ${waterPct}% | 水門 ${openGates}/3開`;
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
    if (this.activeTool === 'facility') {
      this.trackerPanelEl.hidden = true;
      return;
    }

    if (this.engine.trackedRobotId) {
      const bot = this.engine.robots.find((r) => r.id === this.engine.trackedRobotId);
      if (!bot) {
        this.engine.trackedRobotId = null;
      } else {
        const sp = SPECIES_MAP.get(bot.speciesId);
        this.trackerPanelEl.hidden = false;
        this.trackerCodeEl.classList.remove('is-facility', 'is-egg');
        this.trackerCodeEl.textContent = bot.uid;
        this.trackerNameEl.textContent = sp ? sp.name : bot.speciesId;
        this.trackerLabel1El.textContent = '様子';
        this.trackerStatusEl.textContent = bot.statusText;
        this.trackerLabel2El.textContent = '電力 / 稼働';
        this.trackerDetail2El.textContent = `${Math.round(bot.energy)}% / ${bot.ageDays.toFixed(1)}日`;
        this.trackerRow3El.hidden = false;
        this.trackerSynergyEl.textContent = `生態役割：${getEcologicalRoleLabel(bot.speciesId)}`;
        this.trackerFacilityActionsEl.hidden = true;
        this.trackerEggActionsEl.hidden = true;
        return;
      }
    }

    if (this.engine.selectedEggId) {
      const egg = this.engine.eggs.find((e) => e.id === this.engine.selectedEggId);
      if (!egg) {
        this.engine.selectedEggId = null;
      } else {
        const meta = EGG_META[egg.kind];
        const sp = SPECIES_MAP.get(egg.speciesId);
        const isDiscovered = Boolean(this.engine.discovered[egg.speciesId]);
        this.trackerPanelEl.hidden = false;
        this.trackerCodeEl.classList.remove('is-facility');
        this.trackerCodeEl.classList.add('is-egg');
        this.trackerCodeEl.textContent = `卵・${meta.name}`;
        this.trackerNameEl.textContent = isDiscovered && sp ? `『${sp.name}』の鼓動` : '未発見種の微弱な信号…';
        this.trackerLabel1El.textContent = '状態';
        this.trackerStatusEl.textContent = getEggStageLabel(egg.progress);
        this.trackerLabel2El.textContent = '孵化 / 温め';
        this.trackerDetail2El.textContent = `${Math.round(egg.progress * 100)}% / ${egg.nurturedCount}回`;
        this.trackerRow3El.hidden = false;
        this.trackerSynergyEl.textContent = `由来：${egg.originText}`;
        this.trackerFacilityActionsEl.hidden = true;
        this.trackerEggActionsEl.hidden = false;
        return;
      }
    }

    if (this.engine.selectedFacilityId) {
      const fac = this.engine.facilities.find((f) => f.id === this.engine.selectedFacilityId);
      if (!fac) {
        this.engine.selectedFacilityId = null;
      } else {
        const def = FACILITY_MAP.get(fac.kind);
        this.trackerPanelEl.hidden = false;
        this.trackerCodeEl.classList.remove('is-egg');
        this.trackerCodeEl.classList.add('is-facility');
        this.trackerCodeEl.textContent = `施設・${def ? def.shortName : fac.kind}`;
        this.trackerNameEl.textContent = def ? def.name : fac.kind;
        this.trackerLabel1El.textContent = '状態';
        this.trackerStatusEl.textContent = fac.lastSynergyLabel;
        this.trackerLabel2El.textContent = '連携 / 設置';
        this.trackerDetail2El.textContent = `${fac.interactions}回 / ${fac.builtDay}日目`;
        this.trackerRow3El.hidden = false;
        this.trackerSynergyEl.textContent = def ? `${def.roleSummary}。${def.synergyText}` : '';
        this.trackerFacilityActionsEl.hidden = false;
        this.trackerEggActionsEl.hidden = true;
        return;
      }
    }

    this.trackerPanelEl.hidden = true;
  }

  private toggleDrawer(mode: DrawerMode): void {
    if (this.activeDrawer === mode || mode === 'none') {
      this.activeDrawer = 'none';
      this.drawerBackdropEl.hidden = true;
      this.dexCanvases = [];
      this.syncControlStates();
      return;
    }
    this.activeDrawer = mode;
    this.drawerBackdropEl.hidden = false;
    this.syncControlStates();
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
    const perks = this.engine.getCollectionPerks();
    const total = perks.totalCount;
    const found = perks.foundCount;
    const unfound = total - found;
    const pct = Math.round((found / Math.max(1, total)) * 100);

    this.drawerTitleEl.textContent = '発見図鑑';
    this.drawerSubtitleEl.textContent = `${perks.rankTitle}｜${found}/${total}種 (${pct}%)`;

    this.drawerFilterBarEl.hidden = false;
    const tabs: Array<{ key: 'all' | 'unfound' | SpeciesTier; label: string }> = [
      { key: 'all', label: `すべて (${total})` },
      { key: 'unfound', label: `未発見 (${unfound})` },
      { key: 'tiny', label: `極小 (${SPECIES_LIST.filter((s) => s.tier === 'tiny').length})` },
      { key: 'medium', label: `中型 (${SPECIES_LIST.filter((s) => s.tier === 'medium').length})` },
      { key: 'large', label: `大型 (${SPECIES_LIST.filter((s) => s.tier === 'large').length})` },
      { key: 'phenomenon', label: `現象連動 (${SPECIES_LIST.filter((s) => s.tier === 'phenomenon').length})` },
      { key: 'legendary', label: `真の希少 (${SPECIES_LIST.filter((s) => s.tier === 'legendary').length})` },
    ];

    this.drawerFilterBarEl.innerHTML = `<div class="btn-group filter-scroll-group">${tabs
      .map(
        (t) =>
          `<button class="bar-btn filter-tab-btn ${this.dexFilter === t.key ? 'is-active' : ''}" data-dex-filter="${t.key}">${t.label}</button>`
      )
      .join('')}</div>`;

    this.drawerFilterBarEl.querySelectorAll<HTMLButtonElement>('[data-dex-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.dexFilter = (btn.dataset.dexFilter as 'all' | 'unfound' | SpeciesTier) || 'all';
        this.renderEncyclopedia();
      });
    });

    const filtered = SPECIES_LIST.filter((sp) => {
      if (this.dexFilter === 'all') return true;
      if (this.dexFilter === 'unfound') return !this.engine.discovered[sp.id];
      return sp.tier === this.dexFilter;
    });

    const nextGoalHtml = perks.nextMilestone
      ? `<span class="dex-next-goal">次の解放（あと<strong>${perks.nextMilestone.targetCount - found}種</strong>）：${this.escapeHtml(perks.nextMilestone.title)} — ${this.escapeHtml(perks.nextMilestone.rewardShort)}</span>`
      : `<span class="dex-next-goal is-complete">★ 全52種コンプリート達成！すべての箱庭祝福・希少種招致が解放済み</span>`;

    const milestonesHtml = COLLECTION_MILESTONES.map((m) => {
      const done = found >= m.targetCount;
      const isNext = perks.nextMilestone?.rank === m.rank;
      const cls = ['dex-milestone-pill', done ? 'is-done' : '', isNext ? 'is-next' : ''].filter(Boolean).join(' ');
      return `
        <div class="${cls}" title="${this.escapeHtml(m.rewardDetail)}">
          <span class="mono-num dex-ms-count">${done ? '✓' : '○'} ${m.targetCount}種</span>
          <span class="dex-ms-reward">${this.escapeHtml(m.rewardShort)}</span>
        </div>
      `;
    }).join('');

    const relicsHtml = RELIC_DEFINITIONS.map((rel) => {
      const hasRelic = Boolean(
        this.engine.collectedRelics[rel.kind] || this.engine.objects.some((o) => o.kind === rel.kind)
      );
      return `
        <div class="dex-relic-slot ${hasRelic ? 'is-owned' : ''}" style="--relic-accent:${rel.accent}" title="${this.escapeHtml(rel.speciesName)}の来訪証">
          <canvas class="dex-relic-canvas" data-relic-slot="${rel.spriteSlot}" data-relic-owned="${hasRelic ? '1' : '0'}" width="24" height="24"></canvas>
          <span class="dex-relic-name">${hasRelic ? this.escapeHtml(rel.name) : '未獲得の希少結晶'}</span>
        </div>
      `;
    }).join('');

    const envStateForLegendaries = {
      day: this.engine.day,
      timePhase: this.engine.timePhase,
      weather: this.engine.weather,
      openGateCount: this.engine.map.openGateCount,
      robots: this.engine.robots,
      objects: this.engine.objects,
      facilities: this.engine.facilities,
    };

    const cardsHtml =
      filtered.length === 0
        ? `<div class="dex-empty-note">この条件に当てはまる未発見の機械生命体はいません。見事な収集率です！</div>`
        : `<div class="dex-grid">${filtered
            .map((sp) => {
              const rec = this.engine.discovered[sp.id];
              const isFound = Boolean(rec);
              const liveBots = this.engine.robots.filter((r) => r.speciesId === sp.id);
              const noStr = `No.${String(sp.dexNumber).padStart(2, '0')}`;
              const cellCls = [
                'dex-cell',
                isFound && sp.tier === 'legendary' ? 'is-legendary-discovered' : '',
              ]
                .filter(Boolean)
                .join(' ');
              const tierCls = sp.tier === 'legendary' ? 'dex-tier-tag tier-legendary' : 'dex-tier-tag';
              const isPredator = Boolean(PREDATOR_PROFILES[sp.id]);
              const roleBadgeHtml = isFound
                ? `<span class="dex-role-chip ${isPredator ? 'is-predator' : ''}">${this.escapeHtml(getEcologicalRoleLabel(sp.id))}</span>`
                : '';

              // Live summoning checklist for the 4 True Legendaries
              let condHtml = '';
              if (sp.tier === 'legendary') {
                const checks = getLegendaryConditionChecks(sp.id, envStateForLegendaries);
                condHtml = `<div class="dex-cond-list">${checks
                  .map(
                    (c) =>
                      `<span class="dex-cond-chip ${c.met ? 'is-met' : ''}">${c.met ? '✓' : '○'} ${this.escapeHtml(c.label)}</span>`
                  )
                  .join('')}</div>`;
              }

              // Action row for discovered species (Locate live bot / Invite unlocked at Rank III or Master)
              let actionsHtml = '';
              if (isFound) {
                const canInvite = sp.tier === 'legendary' ? perks.canInviteLegendary : perks.canInviteFound;
                const inviteLockHint =
                  sp.tier === 'legendary' ? '52種コンプで解放' : '34種(Rank III)で解放';
                const inviteLabel = canInvite
                  ? this.engine.inviteCooldown > 0
                    ? `待機 ${Math.ceil(this.engine.inviteCooldown)}s`
                    : '来訪を促す'
                  : inviteLockHint;
                actionsHtml = `
                  <div class="dex-card-actions">
                    ${
                      liveBots.length > 0
                        ? `<button class="bar-btn dex-action-btn is-locate" data-dex-locate="${sp.id}">稼働${liveBots.length}機・探す</button>`
                        : `<span class="dex-absent-tag">現在不在</span>`
                    }
                    <button class="bar-btn dex-action-btn ${canInvite ? 'is-invite' : 'is-locked'}" data-dex-invite="${sp.id}" ${canInvite ? '' : 'title="' + inviteLockHint + '"'}>${inviteLabel}</button>
                  </div>
                `;
              }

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
                    ${roleBadgeHtml}
                    <p class="dex-desc ${isFound ? '' : 'is-hint'}">
                      ${isFound ? this.escapeHtml(sp.description) : `出現ヒント：${this.escapeHtml(sp.undiscoveredHint)}`}
                    </p>
                    ${condHtml}
                    ${actionsHtml}
                  </div>
                </article>
              `;
            })
            .join('')}</div>`;

    this.drawerBodyEl.innerHTML = `
      <section class="dex-progress-card">
        <div class="dex-progress-top">
          <div class="dex-rank-badge ${perks.isComplete ? 'is-complete' : ''}">${this.escapeHtml(perks.rankTitle)}</div>
          <div class="mono-num dex-progress-num">${found} / ${total}種 (${pct}%)</div>
        </div>
        <div class="dex-progress-track">
          <div class="dex-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="dex-goal-row">${nextGoalHtml}</div>
        <div class="dex-milestones-grid">${milestonesHtml}</div>
        <div class="dex-relics-row">
          <span class="dex-relics-label">希少結晶コレクション</span>
          <div class="dex-relics-slots">${relicsHtml}</div>
        </div>
        <div class="dex-feedback-line" id="dex-feedback-line" hidden></div>
      </section>
      ${cardsHtml}
    `;

    // Paint relic crystal sprites
    this.drawerBodyEl.querySelectorAll<HTMLCanvasElement>('[data-relic-slot]').forEach((canvas) => {
      const slot = Number(canvas.dataset.relicSlot || 9);
      const owned = canvas.dataset.relicOwned === '1';
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 24, 24);
      ctx.save();
      if (!owned) ctx.globalAlpha = 0.24;
      ctx.drawImage(this.assets.objects, slot * 24, 0, 24, 24, 0, 0, 24, 24);
      ctx.restore();
    });

    // Bind Locate button -> jump camera right to a live bot of that species!
    this.drawerBodyEl.querySelectorAll<HTMLButtonElement>('[data-dex-locate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const spId = btn.dataset.dexLocate!;
        const live = this.engine.robots.find((r) => r.speciesId === spId);
        if (!live) return;
        this.activeTool = 'observe';
        this.engine.trackedRobotId = live.id;
        this.engine.selectedFacilityId = null;
        this.engine.selectedEggId = null;
        this.renderer.focusWorldPoint(live.x, live.y);
        this.toggleDrawer('none');
        this.updateTrackerHUD();
      });
    });

    // Bind Invite button -> invite favorite discovered species via Ancient Core!
    this.drawerBodyEl.querySelectorAll<HTMLButtonElement>('[data-dex-invite]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const spId = btn.dataset.dexInvite!;
        const res = this.engine.playerInviteSpecies(spId);
        if (!res.ok) {
          const fb = this.drawerBodyEl.querySelector<HTMLElement>('#dex-feedback-line');
          if (fb && res.reason) {
            fb.hidden = false;
            fb.textContent = res.reason;
          }
          return;
        }
        if (res.bot) {
          this.activeTool = 'observe';
          this.renderer.focusWorldPoint(res.bot.x, res.bot.y);
          this.toggleDrawer('none');
          this.updateTrackerHUD();
          this.refreshLegendaryLivePill();
        }
      });
    });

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
    const perks = this.engine.getCollectionPerks();
    const foundCount = perks.foundCount;
    const maxTotalFac = perks.maxTotalFacilities;
    const maxPerFac = perks.maxPerFacilityKind;

    let tiny = 0, medium = 0, large = 0, special = 0;
    for (const r of this.engine.robots) {
      const sp = SPECIES_MAP.get(r.speciesId);
      if (!sp) continue;
      if (sp.tier === 'tiny') tiny++;
      else if (sp.tier === 'medium') medium++;
      else if (sp.tier === 'large') large++;
      else special++;
    }

    const relicCount = Object.keys(this.engine.collectedRelics).filter((k) => this.engine.collectedRelics[k]).length;
    const towerCount = this.engine.objects.filter((o) => o.kind === 'stone_tower').length;

    const facilityCardsHtml = FACILITY_LIST.map((def) => {
      const builtList = this.engine.facilities.filter((f) => f.kind === def.kind);
      const totalSynergies = builtList.reduce((acc, f) => acc + f.interactions, 0);
      return `
        <article class="stats-fac-card ${builtList.length > 0 ? 'is-built' : ''}">
          <div class="stats-fac-icon-box">
            <canvas class="stats-fac-canvas" data-fac-icon="${def.kind}" width="32" height="32"></canvas>
          </div>
          <div class="stats-fac-info">
            <div class="stats-fac-head">
              <span class="stats-fac-name">${this.escapeHtml(def.name)}</span>
              <span class="mono-num stats-fac-count">${builtList.length}/${maxPerFac}基・連携${totalSynergies}回</span>
            </div>
            <p class="stats-fac-role">${this.escapeHtml(def.roleSummary)}</p>
            <p class="stats-fac-synergy">連携：${this.escapeHtml(def.synergyText)}</p>
          </div>
        </article>
      `;
    }).join('');

    this.drawerBodyEl.innerHTML = `
      <div class="stats-section">
        <div class="stats-heading">現在の箱庭サマリー（${this.escapeHtml(perks.rankTitle)}）</div>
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
        <div class="stats-heading">広域フィールド・食物連鎖・機械卵サイクル</div>
        <div class="stats-kv-row">
          <div class="stats-kv-cell">
            <div class="stats-kv-label">孵化待ちの卵・繭</div>
            <div class="stats-kv-value">${this.engine.eggs.length}個</div>
          </div>
          <div class="stats-kv-cell">
            <div class="stats-kv-label">累計孵化数</div>
            <div class="stats-kv-value">${this.engine.hatchedCount}体</div>
          </div>
          <div class="stats-kv-cell">
            <div class="stats-kv-label">捕食・分解サイクル</div>
            <div class="stats-kv-value">${this.engine.predationCount}回</div>
          </div>
          <div class="stats-kv-cell">
            <div class="stats-kv-label">フィールド広さ</div>
            <div class="stats-kv-value">96×64</div>
          </div>
        </div>
        <div class="stats-eco-guide">
          <p><strong>機械の卵・繭：</strong>新たな生命は「星屑の種繭」「真鍮の歯車繭」「水泡の真珠卵」「古代の巨核」として生まれ、施設や仲間の温め・タップ後の「そっと温める」で3段階を経て孵化します。</p>
          <p><strong>弱肉強食と安全地帯：</strong>錬金ツボ機・庭師ハサミ機・移動熔炉機・水路クジラ機・浮遊マンタ機などの捕食機は空腹時に小型機を追跡し、捕獲したエネルギーで新たな卵を産みます。丸まりダンゴ機は球体装甲で撃退し、古代パーツ工房や守護スフィンクス機・苔むした原初の番人の周囲は安全地帯です。</p>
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
            <div class="stats-kv-label">施設 / 石塔 / 希少結晶</div>
            <div class="stats-kv-value">${this.engine.facilities.length}/${maxTotalFac}・${towerCount}・${relicCount}/4</div>
          </div>
        </div>
      </div>

      <div class="stats-section">
        <div class="stats-heading">古代施設と機械生命体の連携一覧（設置中 ${this.engine.facilities.length}/${maxTotalFac}基）</div>
        <div class="stats-fac-grid">${facilityCardsHtml}</div>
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

      <div class="stats-section stats-footer-actions">
        <button class="bar-btn danger-btn stats-reset-btn" id="stats-reset-trigger">箱庭の記録を初期化する</button>
      </div>
    `;

    this.paintFacilityIcons(this.drawerBodyEl);

    const resetBtn = this.drawerBodyEl.querySelector<HTMLButtonElement>('#stats-reset-trigger');
    resetBtn?.addEventListener('click', () => {
      this.confirmModalEl.hidden = false;
    });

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
