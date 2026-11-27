import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MeshoptDecoder } from 'meshoptimizer';
import { createMuseumEnvironment, createMuseumPedestal } from './StudioEnvironment';
import { RELICS } from '../data/relics';
import type {
  GeneratedManifest,
  QualityTier,
  RelicItem
} from '../types/relic';

export interface HotspotScreenPoint {
  id: string;
  index: number;
  title: string;
  x: number;
  y: number;
  visible: boolean;
  occluded: boolean;
}

export interface StageCallbacks {
  onLoadProgress?: (percent: number, stageLabel: string) => void;
  onLoadComplete?: (relic: RelicItem, tier: QualityTier, reunionActive: boolean) => void;
  onLoadError?: (message: string) => void;
  onHotspotsProject?: (points: HotspotScreenPoint[]) => void;
  onUserInteract?: () => void;
}

interface CameraTween {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  startTime: number;
  duration: number;
}

export class RelicStage {
  private container: HTMLElement;
  private manifest: GeneratedManifest;
  private callbacks: StageCallbacks;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private loader: GLTFLoader;
  private pedestal: THREE.Group;

  private ambientLight: THREE.HemisphereLight;
  private keyLight: THREE.SpotLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private rakingLight: THREE.SpotLight;

  private artifactRoot: THREE.Group;
  private primaryGroup: THREE.Group | null = null;
  private pairedLidGroup: THREE.Group | null = null;
  private rawCache = new Map<string, THREE.Group>();
  private readonly maxRawCacheEntries = 2;

  private currentRelic: RelicItem | null = null;
  private currentTier: QualityTier = 'hd';
  private reunionActive = false;
  private reunionExplode = 0; // 0 = seated flush, 1 = lifted

  private rakingEnabled = false;
  private rakingAzimuthDeg = 42;
  private rakingElevationDeg = 22;
  private pointerFollowLight = false;

  private autoRotate = true;
  private cameraTween: CameraTween | null = null;
  private loadToken = 0;
  private animFrameId = 0;
  private disposed = false;

  private modelRadius = 0.85;
  private modelHeight = 1.2;
  private mobileLayout = false;

  constructor(
    container: HTMLElement,
    manifest: GeneratedManifest,
    callbacks: StageCallbacks = {}
  ) {
    this.container = container;
    this.manifest = manifest;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.03,
      60
    );
    this.camera.position.set(0, 1.1, 2.8);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    const envMap = createMuseumEnvironment(this.renderer);
    this.scene.environment = envMap;

    // 展厅灯光系统
    this.ambientLight = new THREE.HemisphereLight(0xf6efe2, 0x1b2028, 0.52);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.SpotLight(0xfff2dd, 4.2, 16, Math.PI / 4.2, 0.55, 1.1);
    this.keyLight.position.set(2.4, 3.8, 2.6);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.bias = -0.0004;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight(0xdce6f2, 0.85);
    this.fillLight.position.set(-2.8, 1.8, 1.8);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0xe5c185, 1.05);
    this.rimLight.position.set(0.5, 2.6, -3.2);
    this.scene.add(this.rimLight);

    // 观物侧光手电（默认关闭，开启时主光压暗，突出低角度斜射浮雕阴影）
    this.rakingLight = new THREE.SpotLight(0xffdfad, 0, 14, Math.PI / 4.5, 0.42, 1.0);
    this.rakingLight.castShadow = true;
    this.rakingLight.shadow.mapSize.set(1024, 1024);
    this.rakingLight.shadow.bias = -0.0003;
    this.scene.add(this.rakingLight);
    this.scene.add(this.rakingLight.target);

    this.pedestal = createMuseumPedestal();
    this.scene.add(this.pedestal);

    this.artifactRoot = new THREE.Group();
    this.scene.add(this.artifactRoot);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = true;
    this.controls.panSpeed = 0.55;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.85;
    this.controls.minDistance = 0.55;
    this.controls.maxDistance = 6.5;
    this.controls.maxPolarAngle = Math.PI * 0.86;
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 0.65;

    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
      this.callbacks.onUserInteract?.();
    });

    this.loader = new GLTFLoader();
    this.loader.setMeshoptDecoder(MeshoptDecoder);

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);

    this.updateRakingLightTransform();
    this.animate();
  }

  public setLayoutMode(isMobile: boolean): void {
    const changed = this.mobileLayout !== isMobile;
    this.mobileLayout = isMobile;
    this.handleResize();
    if (changed && this.currentRelic) {
      this.resetCamera(true);
    }
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    if (this.mobileLayout) {
      // Shift optical center slightly upward so vessel sits cleanly above bottom drawer
      this.camera.setViewOffset(w, h, 0, Math.round(h * 0.095), w, h);
    } else if (w >= 960) {
      // Shift optical center left of right-hand curatorial plaque and above bottom dock
      const panelW = Math.min(418, w * 0.34);
      const offsetX = Math.round(panelW * 0.44);
      const offsetY = Math.round(h * 0.032);
      this.camera.setViewOffset(w, h, offsetX, offsetY, w, h);
    } else {
      this.camera.clearViewOffset();
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerMove = (ev: PointerEvent): void => {
    if (!this.rakingEnabled || !this.pointerFollowLight) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((ev.clientY - rect.top) / rect.height) * 2 - 1);
    this.rakingAzimuthDeg = nx * 115;
    this.rakingElevationDeg = Math.max(4, Math.min(72, 28 + ny * 34));
    this.updateRakingLightTransform();
  };

  public async loadRelic(
    relic: RelicItem,
    tier: QualityTier,
    options: { reunion?: boolean } = {}
  ): Promise<void> {
    const token = ++this.loadToken;
    const prevRelicId = this.currentRelic?.id ?? null;
    const prevReunion = this.reunionActive;

    this.currentRelic = relic;
    this.currentTier = tier;
    const canReunion = Boolean(relic.pairedRelicId);
    this.reunionActive = canReunion && Boolean(options.reunion);
    const preserveView = prevRelicId === relic.id && prevReunion === this.reunionActive;

    // 原片 8K 模式下解锁微距镜头下限，便于在展馆 4K 大屏上贴近审视范线与开片
    this.controls.minDistance = tier === 'raw' ? 0.28 : 0.55;

    this.callbacks.onLoadProgress?.(
      6,
      tier === 'raw'
        ? `正在调取「${relic.shortName}」展馆无损 8K 原片...`
        : `正在调取「${relic.shortName}」三维典藏...`
    );

    try {
      await MeshoptDecoder.ready;

      if (tier === 'raw') {
        if (this.reunionActive) {
          const bodyRelic = RELICS.find((r) => r.id === 'lei-body')!;
          const lidRelic = RELICS.find((r) => r.id === 'lei-lid')!;

          const bodyGrp = await this.loadOrGetCachedRawGroup(bodyRelic, (pct, msg) => {
            if (token === this.loadToken) {
              this.callbacks.onLoadProgress?.(8 + Math.round(pct * 0.45), msg);
            }
          });
          if (token !== this.loadToken) return;

          const lidGrp = await this.loadOrGetCachedRawGroup(lidRelic, (pct, msg) => {
            if (token === this.loadToken) {
              this.callbacks.onLoadProgress?.(53 + Math.round(pct * 0.44), msg);
            }
          });
          if (token !== this.loadToken) return;

          this.clearArtifactMeshes();
          this.primaryGroup = bodyGrp;
          this.pairedLidGroup = lidGrp;
          this.artifactRoot.add(this.primaryGroup);
          this.artifactRoot.add(this.pairedLidGroup);
          this.applyReunionLidOffset();

          const combinedH =
            this.manifest.reunionAlignment.combinedHeightClosed +
            this.reunionExplode * this.manifest.reunionAlignment.explodedDeltaY;
          const bodySize = this.manifest.artifacts['lei-body'].bounds.size;
          this.modelHeight = combinedH;
          this.modelRadius = Math.max(bodySize[0], combinedH, bodySize[2]) * 0.52;
          this.pedestal.visible = true;
          this.pedestal.scale.setScalar(0.95);
        } else {
          const rawGrp = await this.loadOrGetCachedRawGroup(relic, (pct, msg) => {
            if (token === this.loadToken) {
              this.callbacks.onLoadProgress?.(pct, msg);
            }
          });
          if (token !== this.loadToken) return;

          this.clearArtifactMeshes();
          this.primaryGroup = rawGrp;
          this.artifactRoot.add(this.primaryGroup);

          const size = this.manifest.artifacts[relic.id].bounds.size;
          const maxY = this.manifest.artifacts[relic.id].bounds.max[1];
          this.modelHeight = maxY;
          this.modelRadius = Math.max(size[0], size[1], size[2]) * 0.54;

          const isRelief = relic.id === 'dragon-wall';
          this.pedestal.visible = true;
          this.pedestal.scale.setScalar(
            isRelief ? 0.72 : Math.max(0.62, Math.min(1.05, Math.max(size[0], size[2]) * 0.75))
          );
        }
      } else if (this.reunionActive) {
        // M.C. 440 器盖合璧模式：固定以器身为底座、器盖居上
        const bodyEntry = this.manifest.artifacts['lei-body'][tier];
        const lidEntry = this.manifest.artifacts['lei-lid'][tier];

        const [bodyGltf, lidGltf] = await Promise.all([
          this.loadGltfWithProgress(bodyEntry.file, (p) => {
            if (token === this.loadToken) {
              this.callbacks.onLoadProgress?.(10 + Math.round(p * 45), '正在载入青铜罍器身...');
            }
          }),
          this.loadGltfWithProgress(lidEntry.file, (p) => {
            if (token === this.loadToken) {
              this.callbacks.onLoadProgress?.(55 + Math.round(p * 40), '正在对位 M.C.440 原配器盖...');
            }
          })
        ]);

        if (token !== this.loadToken) return;
        this.clearArtifactMeshes();

        this.primaryGroup = bodyGltf.scene;
        this.pairedLidGroup = lidGltf.scene;
        this.tuneMaterials(this.primaryGroup, relic);
        this.tuneMaterials(this.pairedLidGroup, relic);

        this.artifactRoot.add(this.primaryGroup);
        this.artifactRoot.add(this.pairedLidGroup);
        this.applyReunionLidOffset();

        const combinedH = this.manifest.reunionAlignment.combinedHeightClosed + this.reunionExplode * this.manifest.reunionAlignment.explodedDeltaY;
        const bodySize = this.manifest.artifacts['lei-body'].bounds.size;
        this.modelHeight = combinedH;
        this.modelRadius = Math.max(bodySize[0], combinedH, bodySize[2]) * 0.52;
        this.pedestal.visible = true;
        this.pedestal.scale.setScalar(0.95);
      } else {
        const entry = this.manifest.artifacts[relic.id]?.[tier];
        if (!entry) {
          throw new Error(`未找到文物资产清单: ${relic.id} (${tier})`);
        }
        const gltf = await this.loadGltfWithProgress(entry.file, (p) => {
          if (token === this.loadToken) {
            this.callbacks.onLoadProgress?.(10 + Math.round(p * 86), `正在解析材质与几何肌理 (${Math.round(p * 100)}%)...`);
          }
        });

        if (token !== this.loadToken) return;
        this.clearArtifactMeshes();

        this.primaryGroup = gltf.scene;
        this.tuneMaterials(this.primaryGroup, relic);
        this.artifactRoot.add(this.primaryGroup);

        const size = this.manifest.artifacts[relic.id].bounds.size;
        const maxY = this.manifest.artifacts[relic.id].bounds.max[1];
        this.modelHeight = maxY;
        this.modelRadius = Math.max(size[0], size[1], size[2]) * 0.54;

        const isRelief = relic.id === 'dragon-wall';
        this.pedestal.visible = true;
        this.pedestal.scale.setScalar(isRelief ? 0.72 : Math.max(0.62, Math.min(1.05, Math.max(size[0], size[2]) * 0.75)));
      }

      this.keyLight.target.position.set(0, this.modelHeight * 0.48, 0);
      this.rakingLight.target.position.set(0, this.modelHeight * 0.5, 0);
      this.updateRakingLightTransform();
      if (!preserveView) {
        this.resetCamera(true);
      }

      this.callbacks.onLoadProgress?.(100, '展陈就绪');
      this.callbacks.onLoadComplete?.(relic, tier, this.reunionActive);
    } catch (err) {
      if (token !== this.loadToken) return;
      const msg = err instanceof Error ? err.message : String(err);
      console.error('RelicStage load error:', err);
      this.callbacks.onLoadError?.(msg);
    }
  }

  private async loadOrGetCachedRawGroup(
    relic: RelicItem,
    onProgress: (pct: number, label: string) => void
  ): Promise<THREE.Group> {
    const cached = this.rawCache.get(relic.id);
    if (cached) {
      // Refresh LRU order
      this.rawCache.delete(relic.id);
      this.rawCache.set(relic.id, cached);
      onProgress(98, `已命中展馆内存缓存「${relic.shortName}」8K 原片`);
      return cached;
    }

    const spec = relic.rawAsset;
    const texLoader = new THREE.TextureLoader();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const loadTex = (url: string | undefined, isSrgb: boolean): Promise<THREE.Texture | null> => {
      if (!url) return Promise.resolve(null);
      return new Promise((resolve, reject) => {
        texLoader.load(
          url,
          (tex) => {
            tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            tex.anisotropy = maxAniso;
            tex.needsUpdate = true;
            resolve(tex);
          },
          undefined,
          (err) => reject(err)
        );
      });
    };

    onProgress(12, `正在直读「${relic.shortName}」${spec.textureResolution}...`);
    const texPromise = Promise.all([
      loadTex(spec.baseColorUrl, true),
      loadTex(spec.normalUrl, false),
      loadTex(spec.bumpUrl, false),
      loadTex(spec.roughnessUrl, false),
      loadTex(spec.metalnessUrl, false),
      loadTex(spec.occlusionUrl, false)
    ]);

    const objLoader = new OBJLoader();
    const rawObjPromise = new Promise<THREE.Group>((resolve, reject) => {
      objLoader.load(
        spec.objUrl,
        (grp) => resolve(grp),
        (evt) => {
          if (evt.lengthComputable && evt.total > 0) {
            const ratio = Math.min(1, evt.loaded / evt.total);
            const loadedMb = (evt.loaded / (1024 * 1024)).toFixed(0);
            const totalMb = (evt.total / (1024 * 1024)).toFixed(0);
            onProgress(
              15 + Math.round(ratio * 75),
              `正在载入全精度原始网格 (${loadedMb}M / ${totalMb}M)...`
            );
          }
        },
        (err) => reject(err)
      );
    });

    const [[baseMap, normalMap, bumpMap, roughnessMap, metalnessMap, aoMap], rawObj] =
      await Promise.all([texPromise, rawObjPromise]);

    onProgress(94, '正在上传 8K 原片贴图至显卡...');

    if (aoMap) {
      aoMap.channel = 0;
    }

    const tuning = relic.materialTuning;
    const mat =
      tuning.clearcoat && tuning.clearcoat > 0
        ? new THREE.MeshPhysicalMaterial({
            map: baseMap,
            normalMap,
            bumpMap,
            bumpScale: spec.bumpScale ?? 0.015,
            roughnessMap,
            metalnessMap,
            aoMap,
            aoMapIntensity: 0.88,
            roughness: spec.fallbackRoughness ?? 0.34,
            metalness: spec.fallbackMetalness ?? 0.04,
            clearcoat: tuning.clearcoat,
            clearcoatRoughness: tuning.clearcoatRoughness ?? 0.16,
            envMapIntensity: tuning.envMapIntensity ?? 1.25
          })
        : new THREE.MeshStandardMaterial({
            map: baseMap,
            normalMap,
            bumpMap,
            bumpScale: spec.bumpScale ?? 0.018,
            roughnessMap,
            metalnessMap,
            aoMap,
            aoMapIntensity: 0.88,
            roughness: spec.fallbackRoughness ?? 1.0,
            metalness: spec.fallbackMetalness ?? 1.0,
            envMapIntensity: tuning.envMapIntensity ?? 1.18
          });

    if (mat.normalMap && tuning.normalScale) {
      mat.normalScale.set(tuning.normalScale, tuning.normalScale);
    }

    rawObj.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = mat;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // 与离线 GLB 完全一致的空间归一化与姿态校准
    rawObj.rotation.y = spec.rotateY;
    rawObj.scale.setScalar(spec.scale);
    rawObj.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(rawObj);
    const centerX = (box.min.x + box.max.x) * 0.5;
    const centerZ = (box.min.z + box.max.z) * 0.5;
    const shiftY = -box.min.y + spec.pedestalLift;
    rawObj.position.set(-centerX, shiftY, -centerZ);

    const wrapper = new THREE.Group();
    wrapper.userData.isCachedRaw = true;
    wrapper.add(rawObj);

    // LRU 淘汰超出上限的原片模型，释放 GPU 显存
    if (this.rawCache.size >= this.maxRawCacheEntries) {
      const oldestKey = this.rawCache.keys().next().value;
      if (oldestKey) {
        const evicted = this.rawCache.get(oldestKey)!;
        this.rawCache.delete(oldestKey);
        this.disposeGroupResources(evicted);
      }
    }
    this.rawCache.set(relic.id, wrapper);
    return wrapper;
  }

  private loadGltfWithProgress(url: string, onProgress: (ratio: number) => void): Promise<{ scene: THREE.Group }> {
    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => resolve(gltf),
        (evt) => {
          if (evt.lengthComputable && evt.total > 0) {
            onProgress(Math.min(1, evt.loaded / evt.total));
          }
        },
        (err) => reject(err)
      );
    });
  }

  private tuneMaterials(root: THREE.Object3D, relic: RelicItem): void {
    const tuning = relic.materialTuning;
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      const srcMat = obj.material as THREE.MeshStandardMaterial;
      if (!srcMat) return;

      // 对卡隆窑瓷器升级为 MeshPhysicalMaterial 以表现温润半透明感雨云青釉层
      if (tuning.clearcoat && tuning.clearcoat > 0) {
        const phys = new THREE.MeshPhysicalMaterial({
          map: srcMat.map,
          normalMap: srcMat.normalMap,
          roughnessMap: srcMat.roughnessMap,
          metalnessMap: srcMat.metalnessMap,
          aoMap: srcMat.aoMap,
          aoMapIntensity: srcMat.aoMapIntensity,
          color: srcMat.color,
          metalness: srcMat.metalness,
          roughness: srcMat.roughness * (tuning.roughnessMultiplier ?? 1),
          clearcoat: tuning.clearcoat,
          clearcoatRoughness: tuning.clearcoatRoughness ?? 0.18,
          envMapIntensity: tuning.envMapIntensity ?? 1.2
        });
        srcMat.dispose();
        obj.material = phys;
      } else {
        srcMat.envMapIntensity = tuning.envMapIntensity ?? 1.15;
        if (srcMat.normalMap && tuning.normalScale) {
          srcMat.normalScale.set(tuning.normalScale, tuning.normalScale);
        }
        if (tuning.roughnessMultiplier) {
          srcMat.roughness = Math.min(1, srcMat.roughness * tuning.roughnessMultiplier);
        }
        srcMat.needsUpdate = true;
      }
    });
  }

  private disposeGroupResources(grp: THREE.Group): void {
    grp.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry?.dispose();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
          if (!m) continue;
          m.map?.dispose();
          m.normalMap?.dispose();
          m.bumpMap?.dispose();
          m.roughnessMap?.dispose();
          m.metalnessMap?.dispose();
          m.aoMap?.dispose();
          m.dispose();
        }
      }
    });
  }

  private clearArtifactMeshes(): void {
    const detachOrDispose = (grp: THREE.Group | null) => {
      if (!grp) return;
      this.artifactRoot.remove(grp);
      // 展馆内存缓存中的原片 8K 模型仅移出场景而不销毁显存，实现二次秒切
      if (!grp.userData.isCachedRaw) {
        this.disposeGroupResources(grp);
      }
    };
    detachOrDispose(this.primaryGroup);
    detachOrDispose(this.pairedLidGroup);
    this.primaryGroup = null;
    this.pairedLidGroup = null;
  }

  public setReunionExplode(ratio: number): void {
    this.reunionExplode = Math.max(0, Math.min(1, ratio));
    this.applyReunionLidOffset();
  }

  private applyReunionLidOffset(): void {
    if (!this.pairedLidGroup) return;
    const [cx, cy, cz] = this.manifest.reunionAlignment.closedLidPosition;
    const lift = this.reunionExplode * this.manifest.reunionAlignment.explodedDeltaY;
    this.pairedLidGroup.position.set(cx, cy + lift, cz);
  }

  public isReunionActive(): boolean {
    return this.reunionActive;
  }

  public getCurrentTier(): QualityTier {
    return this.currentTier;
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
    this.controls.autoRotate = enabled;
  }

  public getAutoRotate(): boolean {
    return this.autoRotate;
  }

  public setRakingLight(options: {
    enabled?: boolean;
    azimuthDeg?: number;
    elevationDeg?: number;
    pointerFollow?: boolean;
  }): void {
    if (options.enabled !== undefined) this.rakingEnabled = options.enabled;
    if (options.azimuthDeg !== undefined) this.rakingAzimuthDeg = options.azimuthDeg;
    if (options.elevationDeg !== undefined) this.rakingElevationDeg = options.elevationDeg;
    if (options.pointerFollow !== undefined) this.pointerFollowLight = options.pointerFollow;

    if (this.rakingEnabled) {
      this.ambientLight.intensity = 0.18;
      this.keyLight.intensity = 0.55;
      this.fillLight.intensity = 0.22;
      this.rimLight.intensity = 0.45;
      this.rakingLight.intensity = 7.4;
    } else {
      this.ambientLight.intensity = 0.52;
      this.keyLight.intensity = 4.2;
      this.fillLight.intensity = 0.85;
      this.rimLight.intensity = 1.05;
      this.rakingLight.intensity = 0;
    }
    this.updateRakingLightTransform();
  }

  private updateRakingLightTransform(): void {
    const az = THREE.MathUtils.degToRad(this.rakingAzimuthDeg);
    const el = THREE.MathUtils.degToRad(this.rakingElevationDeg);
    const dist = 3.2;
    const targetY = this.modelHeight * 0.5;
    const x = Math.sin(az) * Math.cos(el) * dist;
    const y = targetY + Math.sin(el) * dist;
    const z = Math.cos(az) * Math.cos(el) * dist;
    this.rakingLight.position.set(x, y, z);
    this.rakingLight.target.position.set(0, targetY, 0);
  }

  public resetCamera(immediate = false): void {
    if (!this.currentRelic) return;
    const cfg = this.currentRelic.defaultCamera;
    const extraDist = this.reunionActive ? 1.18 : 1.0;
    this.moveToSpherical(
      cfg.azimuth,
      cfg.polar,
      cfg.distanceFactor * extraDist * 1.42,
      cfg.targetHeightRatio,
      immediate ? 0 : 780
    );
  }

  public applyCameraPreset(presetId: string): void {
    if (!this.currentRelic) return;
    const preset = this.currentRelic.presets.find((p) => p.id === presetId);
    if (!preset) return;
    this.moveToSpherical(
      preset.azimuth,
      preset.polar,
      preset.distanceFactor * (this.reunionActive ? 1.16 : 1.0) * 1.42,
      preset.targetHeightRatio,
      820
    );
  }

  public focusHotspot(hotspotId: string): void {
    if (!this.currentRelic) return;
    const hsMeta = this.currentRelic.hotspots.find((h) => h.id === hotspotId);
    const sampled = this.resolveHotspotWorldCoord(hotspotId);
    if (!sampled) return;

    const target = sampled.position.clone();
    const normal = sampled.normal.clone();
    // 保持舒适俯仰角，避免极端贴地仰角
    normal.y = Math.max(-0.25, Math.min(0.75, normal.y + 0.16));
    normal.normalize();

    const aspectBoost = this.camera.aspect < 1 ? Math.min(1.42, 1 / Math.pow(this.camera.aspect, 0.42)) : 1.0;
    const dist = this.modelRadius * (hsMeta?.cameraDistanceFactor ?? 1.42) * 1.25 * aspectBoost;
    const endPos = target.clone().addScaledVector(normal, dist);

    this.tweenCameraTo(endPos, target, 860);
  }

  private resolveHotspotWorldCoord(hotspotId: string): { position: THREE.Vector3; normal: THREE.Vector3 } | null {
    if (!this.currentRelic) return null;

    if (this.reunionActive) {
      // 合璧状态下支持同时查询器身或器盖看点
      const bodySample = this.manifest.artifacts['lei-body']?.hotspots[hotspotId];
      if (bodySample) {
        return {
          position: new THREE.Vector3(...bodySample.position),
          normal: new THREE.Vector3(...bodySample.normal)
        };
      }
      const lidSample = this.manifest.artifacts['lei-lid']?.hotspots[hotspotId];
      if (lidSample) {
        const [cx, cy, cz] = this.manifest.reunionAlignment.closedLidPosition;
        const lift = this.reunionExplode * this.manifest.reunionAlignment.explodedDeltaY;
        return {
          position: new THREE.Vector3(
            lidSample.position[0] + cx,
            lidSample.position[1] + cy + lift,
            lidSample.position[2] + cz
          ),
          normal: new THREE.Vector3(...lidSample.normal)
        };
      }
    }

    const sample = this.manifest.artifacts[this.currentRelic.id]?.hotspots[hotspotId];
    if (!sample) return null;
    return {
      position: new THREE.Vector3(...sample.position),
      normal: new THREE.Vector3(...sample.normal)
    };
  }

  private moveToSpherical(
    azimuth: number,
    polar: number,
    distanceFactor: number,
    targetHeightRatio: number,
    durationMs: number
  ): void {
    const target = new THREE.Vector3(0, this.modelHeight * targetHeightRatio, 0);
    const aspectBoost =
      this.camera.aspect < 1.0
        ? Math.min(1.52, 1.0 / Math.pow(Math.max(0.38, this.camera.aspect), 0.46))
        : 1.0;
    const dist = Math.max(0.85, this.modelRadius * distanceFactor * aspectBoost);
    const sinPhi = Math.sin(polar);
    const endPos = new THREE.Vector3(
      target.x + dist * sinPhi * Math.sin(azimuth),
      target.y + dist * Math.cos(polar),
      target.z + dist * sinPhi * Math.cos(azimuth)
    );
    if (durationMs <= 0) {
      this.cameraTween = null;
      this.camera.position.copy(endPos);
      this.controls.target.copy(target);
      this.controls.update();
    } else {
      this.tweenCameraTo(endPos, target, durationMs);
    }
  }

  private tweenCameraTo(endPos: THREE.Vector3, endTarget: THREE.Vector3, duration: number): void {
    this.cameraTween = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      startTime: performance.now(),
      duration
    };
  }

  private projectHotspots(): void {
    if (!this.callbacks.onHotspotsProject || !this.currentRelic || !this.primaryGroup) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const camDir = new THREE.Vector3();
    const projected = new THREE.Vector3();
    const out: HotspotScreenPoint[] = [];

    this.currentRelic.hotspots.forEach((hs, idx) => {
      const world = this.resolveHotspotWorldCoord(hs.id);
      if (!world) return;

      projected.copy(world.position).project(this.camera);
      const inFrustum = projected.z >= -1 && projected.z <= 1;
      camDir.subVectors(this.camera.position, world.position).normalize();
      const facingDot = world.normal.dot(camDir);

      const x = (projected.x * 0.5 + 0.5) * width;
      const y = (-projected.y * 0.5 + 0.5) * height;

      out.push({
        id: hs.id,
        index: idx + 1,
        title: hs.title,
        x,
        y,
        visible: inFrustum,
        occluded: facingDot < -0.12
      });
    });

    this.callbacks.onHotspotsProject(out);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.animFrameId = requestAnimationFrame(this.animate);

    if (this.cameraTween) {
      const elapsed = performance.now() - this.cameraTween.startTime;
      const t = Math.min(1, elapsed / this.cameraTween.duration);
      // Cubic ease-out for silky museum camera motion
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.cameraTween.startPos, this.cameraTween.endPos, ease);
      this.controls.target.lerpVectors(this.cameraTween.startTarget, this.cameraTween.endTarget, ease);
      if (t >= 1) {
        this.cameraTween = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.projectHotspots();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.clearArtifactMeshes();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
