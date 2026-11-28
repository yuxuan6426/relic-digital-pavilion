import { EXHIBITION_META, RELICS } from '../data/relics';
import { RelicStage, type HotspotScreenPoint } from '../viewer/RelicStage';
import type {
  GeneratedManifest,
  QualityTier,
  RelicItem,
  ViewMode
} from '../types/relic';

type DrawerState = 'peek' | 'half' | 'full';
type TabKey = 'story' | 'hotspots' | 'archive';
type InspectorPanel = 'none' | 'raking' | 'reunion';

export class ExhibitionApp {
  private manifest: GeneratedManifest;
  private stage: RelicStage;

  private currentIndex = 0;
  private viewModeSetting: ViewMode = 'auto';
  private effectiveMobile = false;
  private qualityOverride: QualityTier | null = null;

  private activeTab: TabKey = 'story';
  private activeHotspotId: string | null = null;
  private activePresetId = 'front';
  private drawerState: DrawerState = 'peek';

  private inspectorMode: InspectorPanel = 'none';
  private rakingEnabled = false;
  private rakingAzimuth = 42;
  private rakingElevation = 22;
  private rakingFollow = false;

  private reunionEnabled = false;
  private reunionExplodePct = 0;

  // 展馆大屏无人值守自动巡展
  private attractActive = false;
  private attractTimer: number | null = null;
  private attractProgressTimer: number | null = null;
  private attractStepStart = 0;
  private readonly attractStepDurationMs = 9500;
  private attractSubStage = 0;
  private idleTimer: number | null = null;
  private readonly kioskIdleTimeoutMs = 60000;

  private pinElements = new Map<string, HTMLButtonElement>();
  private layoutObserver: ResizeObserver | null = null;

  constructor(manifest: GeneratedManifest) {
    this.manifest = manifest;

    const canvasHost = document.getElementById('canvas-host')!;
    this.stage = new RelicStage(canvasHost, manifest, {
      onLoadProgress: (pct, label) => this.updateLoadingVeil(true, pct, label),
      onLoadComplete: (relic, tier, reunion) => {
        this.updateLoadingVeil(false, 100, '展陈就绪');
        this.updateQualityBadge(relic, tier, reunion);
      },
      onLoadError: (msg) => {
        this.updateLoadingVeil(false, 0, '');
        console.error(msg);
      },
      onHotspotsProject: (pts) => this.syncProjectedHotspots(pts),
      onUserInteract: () => this.handleUserActivity()
    });

    this.initStaticTexts();
    this.renderDock();
    this.bindEvents();
    this.initLayoutMetricsObserver();
    this.setDrawerState('peek');
    this.syncResponsiveMode(false);
    this.selectRelic(0);
    this.resetIdleTimer();
  }

  private get currentRelic(): RelicItem {
    return RELICS[this.currentIndex];
  }

  private get effectiveQuality(): QualityTier {
    if (this.qualityOverride) return this.qualityOverride;
    return this.effectiveMobile ? 'mobile' : 'hd';
  }

  private initStaticTexts(): void {
    document.getElementById('exhibition-title')!.textContent = EXHIBITION_META.title;
    document.getElementById('exhibition-subtitle')!.textContent = EXHIBITION_META.subtitle;
    document.getElementById('preface-text')!.textContent = EXHIBITION_META.curatorPreface;
  }

  private bindEvents(): void {
    // 视图模式胶囊
    document.querySelectorAll<HTMLButtonElement>('[data-view-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.handleUserActivity();
        this.viewModeSetting = (btn.dataset.viewMode as ViewMode) || 'auto';
        document.querySelectorAll('[data-view-mode]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        this.syncResponsiveMode(true);
      });
    });

    // 画质切换（标准高清 HD <-> 轻量流畅 Mobile）
    document.getElementById('btn-quality-toggle')!.addEventListener('click', () => {
      this.handleUserActivity();
      const next: QualityTier = this.effectiveQuality === 'hd' ? 'mobile' : 'hd';
      this.qualityOverride = next;
      document.getElementById('btn-raw-8k')?.classList.remove('active');
      this.stage.loadRelic(this.currentRelic, next, { reunion: this.reunionEnabled });
    });

    // 展馆大屏专属：原片 8K 无损直读模式开关
    const btnRaw8k = document.getElementById('btn-raw-8k')!;
    btnRaw8k.addEventListener('click', () => {
      this.handleUserActivity();
      const enteringRaw = this.effectiveQuality !== 'raw';
      const next: QualityTier = enteringRaw ? 'raw' : 'hd';
      this.qualityOverride = next;
      btnRaw8k.classList.toggle('active', enteringRaw);
      document.getElementById('raw-8k-label')!.textContent = enteringRaw ? '原片已开' : '原片无损';
      this.stage.loadRelic(this.currentRelic, next, { reunion: this.reunionEnabled });
    });

    // 策展序言弹窗
    const modal = document.getElementById('preface-modal')!;
    const openModal = () => {
      this.handleUserActivity();
      modal.classList.remove('hidden');
    };
    document.getElementById('btn-preface')!.addEventListener('click', openModal);
    document.getElementById('btn-preface-mobile')?.addEventListener('click', openModal);
    document.getElementById('btn-close-modal')!.addEventListener('click', () => {
      modal.classList.add('hidden');
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });

    // 展签页签切换
    document.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.handleUserActivity();
        this.activeTab = (btn.dataset.tab as TabKey) || 'story';
        document.querySelectorAll('.tab-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        if (this.effectiveMobile && this.drawerState === 'peek') {
          this.setDrawerState('half');
        }
        this.renderPlaqueBody();
      });
    });

    // 手机抽屉手势栏与快捷切器
    document.getElementById('drawer-handle')!.addEventListener('click', () => {
      this.handleUserActivity();
      const order: DrawerState[] = ['peek', 'half', 'full'];
      const next = order[(order.indexOf(this.drawerState) + 1) % order.length];
      this.setDrawerState(next);
    });
    document.getElementById('btn-mob-expand')!.addEventListener('click', () => {
      this.handleUserActivity();
      this.setDrawerState(this.drawerState === 'peek' ? 'half' : this.drawerState === 'half' ? 'full' : 'peek');
    });
    document.getElementById('btn-mob-prev')!.addEventListener('click', () => {
      this.handleUserActivity();
      this.selectRelic((this.currentIndex - 1 + RELICS.length) % RELICS.length);
    });
    document.getElementById('btn-mob-next')!.addEventListener('click', () => {
      this.handleUserActivity();
      this.selectRelic((this.currentIndex + 1) % RELICS.length);
    });

    // 舞台工具栏
    document.getElementById('btn-reset-cam')!.addEventListener('click', () => {
      this.handleUserActivity();
      this.activeHotspotId = null;
      this.activePresetId = 'front';
      this.syncHotspotActiveStates();
      this.renderPresets();
      this.stage.resetCamera(false);
    });

    const btnAuto = document.getElementById('btn-autorotate')!;
    btnAuto.addEventListener('click', () => {
      this.handleUserActivity();
      const next = !this.stage.getAutoRotate();
      this.stage.setAutoRotate(next);
      btnAuto.classList.toggle('active', next);
    });

    document.getElementById('btn-raking-light')!.addEventListener('click', () => {
      this.handleUserActivity();
      if (this.inspectorMode === 'raking' && this.rakingEnabled) {
        this.disableRakingLight();
        return;
      }
      this.rakingEnabled = true;
      this.inspectorMode = 'raking';
      if (this.effectiveMobile && this.drawerState !== 'peek') {
        this.setDrawerState('peek');
      }
      this.stage.setRakingLight({
        enabled: true,
        azimuthDeg: this.rakingAzimuth,
        elevationDeg: this.rakingElevation,
        pointerFollow: this.rakingFollow
      });
      document.getElementById('btn-raking-light')!.classList.add('active');
      this.renderInspector();
    });

    document.getElementById('btn-reunion')!.addEventListener('click', () => {
      this.handleUserActivity();
      if (!this.reunionEnabled) {
        this.reunionEnabled = true;
        this.reunionExplodePct = 0;
        this.inspectorMode = 'reunion';
        if (this.effectiveMobile && this.drawerState !== 'peek') {
          this.setDrawerState('peek');
        }
        document.getElementById('btn-reunion')!.classList.add('active');
        this.stage.setReunionExplode(0);
        this.stage.loadRelic(this.currentRelic, this.effectiveQuality, { reunion: true });
        this.renderInspector();
        return;
      }
      if (this.inspectorMode !== 'reunion') {
        this.inspectorMode = 'reunion';
        if (this.effectiveMobile && this.drawerState !== 'peek') {
          this.setDrawerState('peek');
        }
        this.renderInspector();
        return;
      }
      this.disableReunion();
    });

    document.getElementById('btn-attract')!.addEventListener('click', () => {
      if (this.attractActive) {
        this.stopAttractMode();
      } else {
        this.startAttractMode();
      }
    });

    window.addEventListener('resize', () => this.syncResponsiveMode(false));

    // 全局指针唤醒巡展与重置待机计时
    window.addEventListener('pointerdown', (ev) => {
      const target = ev.target as HTMLElement | null;
      if (target?.closest('#btn-attract')) return;
      this.handleUserActivity();
    });
  }

  private syncResponsiveMode(reloadIfTierChanged: boolean): void {
    const prevQuality = this.effectiveQuality;
    const isNarrowOrPortrait =
      window.innerWidth <= 900 || window.innerHeight > window.innerWidth * 1.05;

    if (this.viewModeSetting === 'auto') {
      this.effectiveMobile = isNarrowOrPortrait;
    } else {
      this.effectiveMobile = this.viewModeSetting === 'mobile';
    }

    const shell = document.getElementById('app-shell')!;
    shell.classList.toggle('mode-mobile', this.effectiveMobile);
    shell.classList.toggle('mode-kiosk', !this.effectiveMobile);
    shell.classList.toggle(
      'mode-mobile-preview',
      this.viewModeSetting === 'mobile' && window.innerWidth > 900
    );

    if (this.effectiveMobile && this.attractActive) {
      this.stopAttractMode();
    }

    // 切入手机模式时自动保护移动端显存，回退原片 8K 至轻量秒开档
    if (this.effectiveMobile && this.qualityOverride === 'raw') {
      this.qualityOverride = null;
      document.getElementById('btn-raw-8k')?.classList.remove('active');
      const lbl = document.getElementById('raw-8k-label');
      if (lbl) lbl.textContent = '原片无损';
    }

    if (this.effectiveMobile && this.drawerState !== 'peek' && this.inspectorMode !== 'none') {
      this.inspectorMode = 'none';
      this.renderInspector();
    }

    this.syncLayoutMetrics();
    this.stage.setLayoutMode(this.effectiveMobile);

    // 触发画布与动态安全区尺寸重算
    requestAnimationFrame(() => {
      this.syncLayoutMetrics();
      this.stage.setLayoutMode(this.effectiveMobile);
    });

    if (reloadIfTierChanged && !this.qualityOverride && prevQuality !== this.effectiveQuality) {
      this.stage.loadRelic(this.currentRelic, this.effectiveQuality, { reunion: this.reunionEnabled });
    }
  }

  public selectRelic(index: number, options: { keepAttract?: boolean } = {}): void {
    if (!options.keepAttract && this.attractActive) {
      this.stopAttractMode();
    }
    this.currentIndex = index;
    const relic = this.currentRelic;

    this.activeHotspotId = null;
    this.activePresetId = relic.presets[0]?.id ?? 'front';

    // 若切换至非 M.C.440 藏品，自动关闭器盖合璧状态
    if (!relic.pairedRelicId) {
      this.reunionEnabled = false;
      if (this.inspectorMode === 'reunion') this.inspectorMode = 'none';
    }

    const reunionBtn = document.getElementById('btn-reunion')!;
    reunionBtn.classList.toggle('hidden', !relic.pairedRelicId);
    reunionBtn.classList.toggle('active', this.reunionEnabled);

    // 更新展签头部
    document.getElementById('relic-numeral')!.textContent = relic.indexNumeral;
    document.getElementById('relic-category')!.textContent = relic.categoryTag;
    document.getElementById('relic-seal')!.textContent = relic.sealText;
    document.getElementById('relic-title')!.textContent = relic.title;
    document.getElementById('relic-original-title')!.textContent = relic.originalTitle;

    this.updateDockActive();
    this.renderPresets();
    this.rebuildHotspotPins();
    this.renderPlaqueBody();
    this.renderInspector();
    this.syncLayoutMetrics();

    this.stage.loadRelic(relic, this.effectiveQuality, { reunion: this.reunionEnabled });
  }

  private renderDock(): void {
    const dock = document.getElementById('relic-dock')!;
    dock.innerHTML = RELICS.map(
      (item, idx) => `
      <button type="button" class="dock-item ${idx === this.currentIndex ? 'active' : ''}" data-relic-idx="${idx}">
        <span class="dock-num">${item.indexNumeral}</span>
        <span class="dock-meta">
          <span class="dock-name">${item.shortName}</span>
          <span class="dock-era">${item.archive.dynasty}</span>
        </span>
      </button>
    `
    ).join('');

    dock.querySelectorAll<HTMLButtonElement>('[data-relic-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.handleUserActivity();
        this.selectRelic(Number(btn.dataset.relicIdx));
      });
    });
  }

  private updateDockActive(): void {
    document.querySelectorAll<HTMLButtonElement>('#relic-dock .dock-item').forEach((el, idx) => {
      el.classList.toggle('active', idx === this.currentIndex);
    });
  }

  private renderPresets(): void {
    const strip = document.getElementById('preset-strip')!;
    strip.innerHTML = this.currentRelic.presets
      .map(
        (p) => `
        <button type="button" class="preset-pill ${p.id === this.activePresetId ? 'active' : ''}" data-preset-id="${p.id}">
          ${p.label}
        </button>
      `
      )
      .join('');

    strip.querySelectorAll<HTMLButtonElement>('[data-preset-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.handleUserActivity();
        const pid = btn.dataset.presetId!;
        this.activePresetId = pid;
        this.activeHotspotId = null;
        this.syncHotspotActiveStates();
        this.renderPresets();
        this.stage.applyCameraPreset(pid);
      });
    });
  }

  private rebuildHotspotPins(): void {
    const layer = document.getElementById('hotspot-layer')!;
    layer.innerHTML = '';
    this.pinElements.clear();

    this.currentRelic.hotspots.forEach((hs, i) => {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'hotspot-pin';
      pin.dataset.hotspotId = hs.id;
      pin.innerHTML = `
        <span class="hotspot-badge">${i + 1}</span>
        <span class="hotspot-tag">${hs.title}</span>
      `;
      pin.addEventListener('click', () => {
        this.handleUserActivity();
        this.activateHotspot(hs.id);
      });
      layer.appendChild(pin);
      this.pinElements.set(hs.id, pin);
    });
  }

  private activateHotspot(hotspotId: string, switchTab = true): void {
    this.activeHotspotId = hotspotId;
    this.stage.setAutoRotate(false);
    document.getElementById('btn-autorotate')!.classList.remove('active');
    this.stage.focusHotspot(hotspotId);

    if (switchTab) {
      this.activeTab = 'hotspots';
      document.querySelectorAll('.tab-btn').forEach((b) =>
        b.classList.toggle('active', (b as HTMLElement).dataset.tab === 'hotspots')
      );
      if (this.effectiveMobile && this.drawerState === 'peek') {
        this.setDrawerState('half');
      }
      this.renderPlaqueBody();
    }
    this.syncHotspotActiveStates();
  }

  private syncHotspotActiveStates(): void {
    this.pinElements.forEach((pin, id) => {
      pin.classList.toggle('active', id === this.activeHotspotId);
    });
    document.querySelectorAll<HTMLElement>('.hotspot-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.hotspotCard === this.activeHotspotId);
    });
  }

  private syncProjectedHotspots(points: HotspotScreenPoint[]): void {
    const frame = document.getElementById('viewport-frame');
    const frameW = frame?.clientWidth || window.innerWidth;
    const rightSafeBoundary = this.effectiveMobile
      ? frameW * 0.56
      : frameW - Math.min(418, frameW * 0.34) - 180;

    for (const pt of points) {
      const el = this.pinElements.get(pt.id);
      if (!el) continue;
      if (!pt.visible) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = 'grid';
      el.style.left = `${pt.x.toFixed(1)}px`;
      el.style.top = `${pt.y.toFixed(1)}px`;
      el.classList.toggle('occluded', pt.occluded);
      el.classList.toggle('flip-left', pt.x > 150 && pt.x > rightSafeBoundary);
    }
  }

  private renderPlaqueBody(): void {
    const body = document.getElementById('plaque-body')!;
    const relic = this.currentRelic;

    if (this.activeTab === 'story') {
      body.innerHTML = `
        <blockquote class="poetic-quote">${relic.poeticLead}</blockquote>
        ${relic.curatorNotes.map((p) => `<p class="curator-paragraph">${p}</p>`).join('')}
        <div class="craft-tags">
          ${relic.craftTags.map((t) => `<span class="craft-chip">${t}</span>`).join('')}
        </div>
      `;
      return;
    }

    if (this.activeTab === 'hotspots') {
      body.innerHTML = `
        <div class="hotspot-card-list">
          ${relic.hotspots
            .map(
              (hs, idx) => `
            <button type="button" class="hotspot-card ${hs.id === this.activeHotspotId ? 'active' : ''}" data-hotspot-card="${hs.id}">
              <div class="hotspot-card-head">
                <span class="hotspot-card-num">${idx + 1}</span>
                <span class="hotspot-card-title">${hs.title}</span>
              </div>
              <p class="hotspot-card-sub">${hs.subtitle}</p>
              <p class="hotspot-card-desc">${hs.description}</p>
            </button>
          `
            )
            .join('')}
        </div>
      `;
      body.querySelectorAll<HTMLButtonElement>('[data-hotspot-card]').forEach((card) => {
        card.addEventListener('click', () => {
          this.handleUserActivity();
          if (this.effectiveMobile && this.drawerState === 'full') {
            this.setDrawerState('half');
          }
          this.activateHotspot(card.dataset.hotspotCard!, false);
          this.syncHotspotActiveStates();
        });
      });
      return;
    }

    // archive tab
    const isRaw = this.effectiveQuality === 'raw';
    const tierInfo = !isRaw ? this.manifest.artifacts[relic.id]?.[this.effectiveQuality as 'hd' | 'mobile'] : null;
    const specLine = isRaw
      ? `展馆原片无损档 (Raw Original) · ${relic.rawAsset.rawTriangles.toLocaleString()} 三角面 · ${relic.rawAsset.textureResolution} · ${relic.rawAsset.rawSizeMb} MB`
      : tierInfo
        ? `${this.effectiveQuality === 'hd' ? '展馆高清档 (HD PBR)' : '掌上轻量档 (Mobile PBR)'} · ${tierInfo.triangles.toLocaleString()} 三角面 · ${tierInfo.sizeMb} MB`
        : '';
    body.innerHTML = `
      <dl class="archive-dl">
        <div class="archive-row">
          <dt>时代纪年</dt>
          <dd>${relic.archive.dynasty}（${relic.archive.dateRange}）</dd>
        </div>
        <div class="archive-row">
          <dt>地域与窑口 / 体系</dt>
          <dd>${relic.archive.origin}</dd>
        </div>
        <div class="archive-row">
          <dt>材质与工艺</dt>
          <dd>${relic.archive.material}</dd>
        </div>
        <div class="archive-row">
          <dt>形制尺寸</dt>
          <dd>${relic.archive.dimensions}</dd>
        </div>
        <div class="archive-row">
          <dt>现藏机构</dt>
          <dd>${relic.archive.collection}</dd>
        </div>
        <div class="archive-row">
          <dt>馆藏登录号</dt>
          <dd>${relic.archive.accessionNo}</dd>
        </div>
        ${
          specLine
            ? `<div class="archive-row">
                <dt>当前三维典藏规格</dt>
                <dd>${specLine}</dd>
              </div>`
            : ''
        }
      </dl>
    `;
  }

  private disableRakingLight(): void {
    this.rakingEnabled = false;
    if (this.inspectorMode === 'raking') {
      this.inspectorMode = 'none';
    }
    this.stage.setRakingLight({
      enabled: false,
      azimuthDeg: this.rakingAzimuth,
      elevationDeg: this.rakingElevation,
      pointerFollow: this.rakingFollow
    });
    document.getElementById('btn-raking-light')!.classList.remove('active');
    this.renderInspector();
  }

  private disableReunion(): void {
    this.reunionEnabled = false;
    this.reunionExplodePct = 0;
    if (this.inspectorMode === 'reunion') {
      this.inspectorMode = 'none';
    }
    document.getElementById('btn-reunion')!.classList.remove('active');
    this.stage.setReunionExplode(0);
    this.stage.loadRelic(this.currentRelic, this.effectiveQuality, { reunion: false });
    this.renderInspector();
  }

  private initLayoutMetricsObserver(): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.layoutObserver = new ResizeObserver(() => this.syncLayoutMetrics());
    const targets = [
      document.getElementById('viewport-frame'),
      document.querySelector('.pavilion-header'),
      document.getElementById('drawer-handle'),
      document.querySelector('.plaque-header'),
      document.getElementById('relic-dock')
    ];
    targets.forEach((el) => {
      if (el) this.layoutObserver!.observe(el);
    });
  }

  private syncLayoutMetrics(): void {
    const frame = document.getElementById('viewport-frame');
    if (!frame) return;

    const header = frame.querySelector<HTMLElement>('.pavilion-header');
    if (header && header.offsetHeight > 0) {
      frame.style.setProperty('--header-h', `${header.offsetHeight}px`);
    }

    const dock = document.getElementById('relic-dock');
    if (dock && !this.effectiveMobile && dock.offsetHeight > 0) {
      frame.style.setProperty('--dock-h', `${dock.offsetHeight}px`);
    }

    const handle = document.getElementById('drawer-handle');
    const plaqueHeader = frame.querySelector<HTMLElement>('.plaque-header');
    if (handle && plaqueHeader && this.effectiveMobile) {
      const peekPx = handle.offsetHeight + plaqueHeader.offsetHeight + 2;
      if (peekPx > 80) {
        frame.style.setProperty('--peek-visible', `${peekPx}px`);
      }
    }
  }

  private renderInspector(): void {
    const shell = document.getElementById('app-shell')!;
    const box = document.getElementById('floating-inspector')!;
    const isOpen = this.inspectorMode !== 'none';
    shell.classList.toggle('inspector-open', isOpen);

    if (!isOpen) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }

    box.classList.remove('hidden');

    if (this.inspectorMode === 'raking') {
      box.innerHTML = `
        <div class="inspector-title-row">
          <strong>观物侧光手电 · 斜射显纹</strong>
          <div class="inspector-actions">
            <button type="button" id="btn-turnoff-raking" class="inspector-action-btn">关闭侧光</button>
            <button type="button" id="btn-close-inspector" class="inspector-close">收起</button>
          </div>
        </div>
        <div class="slider-row">
          <div class="slider-label">
            <span>光线环绕角度</span>
            <span id="lbl-raking-az">${Math.round(this.rakingAzimuth)}°</span>
          </div>
          <input type="range" id="rng-raking-az" min="-180" max="180" value="${this.rakingAzimuth}" />
        </div>
        <div class="slider-row">
          <div class="slider-label">
            <span>掠射高低仰角</span>
            <span id="lbl-raking-el">${Math.round(this.rakingElevation)}°</span>
          </div>
          <input type="range" id="rng-raking-el" min="5" max="72" value="${this.rakingElevation}" />
        </div>
        <label class="follow-toggle-row">
          <span>随鼠标/手指移动探照</span>
          <input type="checkbox" id="chk-raking-follow" ${this.rakingFollow ? 'checked' : ''} />
        </label>
      `;

      document.getElementById('btn-turnoff-raking')!.addEventListener('click', () => {
        this.handleUserActivity();
        this.disableRakingLight();
      });
      document.getElementById('btn-close-inspector')!.addEventListener('click', () => {
        this.handleUserActivity();
        this.inspectorMode = 'none';
        this.renderInspector();
      });

      const azInput = document.getElementById('rng-raking-az') as HTMLInputElement;
      const elInput = document.getElementById('rng-raking-el') as HTMLInputElement;
      const followChk = document.getElementById('chk-raking-follow') as HTMLInputElement;

      azInput.addEventListener('input', () => {
        this.rakingAzimuth = Number(azInput.value);
        document.getElementById('lbl-raking-az')!.textContent = `${this.rakingAzimuth}°`;
        this.stage.setRakingLight({ azimuthDeg: this.rakingAzimuth });
      });
      elInput.addEventListener('input', () => {
        this.rakingElevation = Number(elInput.value);
        document.getElementById('lbl-raking-el')!.textContent = `${this.rakingElevation}°`;
        this.stage.setRakingLight({ elevationDeg: this.rakingElevation });
      });
      followChk.addEventListener('change', () => {
        this.rakingFollow = followChk.checked;
        this.stage.setRakingLight({ pointerFollow: this.rakingFollow });
      });
      return;
    }

    if (this.inspectorMode === 'reunion') {
      box.innerHTML = `
        <div class="inspector-title-row">
          <strong>M.C. 440 西周青铜罍 · 器盖合璧</strong>
          <div class="inspector-actions">
            <button type="button" id="btn-turnoff-reunion" class="inspector-action-btn">退出合璧</button>
            <button type="button" id="btn-close-inspector" class="inspector-close">收起</button>
          </div>
        </div>
        <div class="slider-row">
          <div class="slider-label">
            <span>子母口扣合 ↔ 悬浮拆解</span>
            <span id="lbl-explode-pct">${this.reunionExplodePct}%</span>
          </div>
          <input type="range" id="rng-reunion-explode" min="0" max="100" value="${this.reunionExplodePct}" />
        </div>
      `;

      document.getElementById('btn-turnoff-reunion')!.addEventListener('click', () => {
        this.handleUserActivity();
        this.disableReunion();
      });
      document.getElementById('btn-close-inspector')!.addEventListener('click', () => {
        this.handleUserActivity();
        this.inspectorMode = 'none';
        this.renderInspector();
      });

      const rng = document.getElementById('rng-reunion-explode') as HTMLInputElement;
      rng.addEventListener('input', () => {
        this.reunionExplodePct = Number(rng.value);
        document.getElementById('lbl-explode-pct')!.textContent = `${this.reunionExplodePct}%`;
        this.stage.setReunionExplode(this.reunionExplodePct / 100);
      });
    }
  }

  private setDrawerState(state: DrawerState): void {
    this.drawerState = state;
    const shell = document.getElementById('app-shell')!;
    shell.classList.remove('drawer-state-peek', 'drawer-state-half', 'drawer-state-full');
    shell.classList.add(`drawer-state-${state}`);

    const panel = document.getElementById('curatorial-panel')!;
    panel.classList.remove('drawer-peek', 'drawer-half', 'drawer-full');
    panel.classList.add(`drawer-${state}`);

    if (this.effectiveMobile && state !== 'peek' && this.inspectorMode !== 'none') {
      this.inspectorMode = 'none';
      this.renderInspector();
    }

    const expandBtn = document.getElementById('btn-mob-expand')!;
    expandBtn.textContent =
      state === 'peek' ? '展签导赏 ▲' : state === 'half' ? '全屏展签 ▲' : '收起展签 ▼';
  }

  private updateLoadingVeil(visible: boolean, percent: number, label: string): void {
    const veil = document.getElementById('loading-veil')!;
    veil.classList.toggle('visible', visible);
    if (!visible && !this.attractActive) {
      this.resetIdleTimer();
    }
    if (label) {
      document.getElementById('loading-title')!.textContent = label;
    }
    document.getElementById('loading-bar-fill')!.style.width = `${Math.max(8, percent)}%`;
  }

  private updateQualityBadge(relic: RelicItem, tier: QualityTier, reunion: boolean): void {
    const dot = document.querySelector('#btn-quality-toggle .dot-indicator')!;
    dot.classList.toggle('hd', tier === 'hd');
    dot.classList.toggle('raw', tier === 'raw');

    const btnRaw8k = document.getElementById('btn-raw-8k');
    if (btnRaw8k) {
      btnRaw8k.classList.toggle('active', tier === 'raw');
      document.getElementById('raw-8k-label')!.textContent = tier === 'raw' ? '原片已开' : '原片无损';
    }

    if (tier === 'raw') {
      const bodyRawMb = RELICS.find((r) => r.id === 'lei-body')?.rawAsset.rawSizeMb ?? 0;
      const lidRawMb = RELICS.find((r) => r.id === 'lei-lid')?.rawAsset.rawSizeMb ?? 0;
      const rawMb = reunion ? (bodyRawMb + lidRawMb).toFixed(0) : relic.rawAsset.rawSizeMb.toFixed(1);
      document.getElementById('quality-label')!.textContent = `原片直读 · ${rawMb}M`;
    } else {
      const info = this.manifest.artifacts[relic.id]?.[tier];
      const mb = reunion
        ? (
            (this.manifest.artifacts['lei-body'][tier].sizeMb || 0) +
            (this.manifest.artifacts['lei-lid'][tier].sizeMb || 0)
          ).toFixed(1)
        : info?.sizeMb.toFixed(1) ?? '';

      document.getElementById('quality-label')!.textContent =
        tier === 'hd' ? `高清典藏 · ${mb}M` : `轻量秒开 · ${mb}M`;
    }

    if (this.activeTab === 'archive') {
      this.renderPlaqueBody();
    }
  }

  // =========================================================
  // 展馆大屏无人值守自动巡展引擎（Kiosk Attract Mode）
  // =========================================================
  private handleUserActivity(): void {
    if (this.attractActive) {
      this.stopAttractMode();
    }
    this.resetIdleTimer();
  }

  private resetIdleTimer(): void {
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
    }
    this.idleTimer = window.setTimeout(() => {
      const isLoading = document.getElementById('loading-veil')!.classList.contains('visible');
      if (!this.effectiveMobile && !this.attractActive && !isLoading) {
        this.startAttractMode();
      }
    }, this.kioskIdleTimeoutMs);
  }

  private startAttractMode(): void {
    this.attractActive = true;
    this.attractSubStage = 0;
    document.getElementById('btn-attract')!.classList.add('active');
    document.getElementById('attract-banner')!.classList.remove('hidden');

    this.stage.setAutoRotate(true);
    document.getElementById('btn-autorotate')!.classList.add('active');

    this.runAttractStep();
    this.attractProgressTimer = window.setInterval(() => {
      const elapsed = performance.now() - this.attractStepStart;
      const pct = Math.min(100, (elapsed / this.attractStepDurationMs) * 100);
      document.getElementById('attract-progress-bar')!.style.width = `${pct.toFixed(1)}%`;
    }, 120);
  }

  private runAttractStep(): void {
    if (!this.attractActive) return;
    this.attractStepStart = performance.now();
    const relic = this.currentRelic;

    if (this.attractSubStage === 0) {
      // 全貌缓转导览
      this.activeHotspotId = null;
      this.syncHotspotActiveStates();
      this.stage.setAutoRotate(true);
      this.stage.resetCamera(false);
      document.getElementById('attract-quote')!.textContent = `【${relic.indexNumeral} · ${relic.shortName}】${relic.poeticLead}`;
      this.attractSubStage = 1;
    } else if (this.attractSubStage === 1 && relic.hotspots[0]) {
      // 推近第一处核心微观看点
      const hs = relic.hotspots[0];
      this.activeHotspotId = hs.id;
      this.syncHotspotActiveStates();
      this.stage.focusHotspot(hs.id);
      document.getElementById('attract-quote')!.textContent = `细部导赏 ·「${hs.title}」—— ${hs.description}`;
      this.attractSubStage = 2;
    } else {
      // 切换下一件馆藏文物
      this.attractSubStage = 0;
      const nextIdx = (this.currentIndex + 1) % RELICS.length;
      this.selectRelic(nextIdx, { keepAttract: true });
      document.getElementById('attract-quote')!.textContent = `【${this.currentRelic.indexNumeral} · ${this.currentRelic.shortName}】${this.currentRelic.poeticLead}`;
      this.attractSubStage = 1;
    }

    this.attractTimer = window.setTimeout(() => this.runAttractStep(), this.attractStepDurationMs);
  }

  private stopAttractMode(): void {
    this.attractActive = false;
    if (this.attractTimer !== null) {
      window.clearTimeout(this.attractTimer);
      this.attractTimer = null;
    }
    if (this.attractProgressTimer !== null) {
      window.clearInterval(this.attractProgressTimer);
      this.attractProgressTimer = null;
    }
    document.getElementById('btn-attract')!.classList.remove('active');
    document.getElementById('attract-banner')!.classList.add('hidden');
  }
}
