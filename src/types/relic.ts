export type ViewMode = 'auto' | 'kiosk' | 'mobile';
export type QualityTier = 'hd' | 'mobile' | 'raw';

export interface RawAssetSpec {
  objUrl: string;
  rawSizeMb: number;
  rawTriangles: number;
  textureResolution: string;
  scale: number;
  rotateY: number;
  pedestalLift: number;
  baseColorUrl: string;
  normalUrl?: string;
  bumpUrl?: string;
  bumpScale?: number;
  roughnessUrl?: string;
  metalnessUrl?: string;
  occlusionUrl?: string;
   fallbackRoughness?: number;
  fallbackMetalness?: number;
}

export interface CameraPreset {
  id: string;
  label: string;
  /** Azimuth angle in radians (0 = +Z front) */
  azimuth: number;
  /** Polar angle in radians from +Y (Math.PI/2 = eye level) */
  polar: number;
  /** Distance multiplier relative to artifact bounding radius */
  distanceFactor: number;
  /** Target Y offset normalized to artifact height (0 = base, 0.5 = center, 1 = top) */
  targetHeightRatio: number;
}

export interface RelicHotspot {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  cameraDistanceFactor?: number;
}

export interface RelicArchiveMeta {
  dynasty: string;
  dateRange: string;
  origin: string;
  material: string;
  dimensions: string;
  collection: string;
  accessionNo: string;
}

export interface RelicMaterialTuning {
  clearcoat?: number;
  clearcoatRoughness?: number;
  envMapIntensity?: number;
  normalScale?: number;
  roughnessMultiplier?: number;
}

export interface RelicItem {
  id: string;
  indexNumeral: string; // 壹 贰 叁 肆 伍
  shortName: string;
  title: string;
  originalTitle: string;
  categoryTag: string;
  sealText: string;
   poeticLead: string;
  curatorNotes: string[];
  craftTags: string[];
  archive: RelicArchiveMeta;
  pairedRelicId?: string;
  reunionRole?: 'body' | 'lid';
  rawAsset: RawAssetSpec;
  materialTuning: RelicMaterialTuning;
  defaultCamera: {
    azimuth: number;
    polar: number;
    distanceFactor: number;
    targetHeightRatio: number;
  };
  presets: CameraPreset[];
  hotspots: RelicHotspot[];
}

export interface SampledHotspotCoord {
  position: [number, number, number];
  normal: [number, number, number];
}

export interface ArtifactBuildEntry {
  bounds: {
    min: [number, number, number];
    max: [number, number, number];
    size: [number, number, number];
    rawCenterXZ: [number, number];
    rawMinMaxY: [number, number];
  };
  hotspots: Record<string, SampledHotspotCoord>;
  hd: { file: string; sizeMb: number; triangles: number };
  mobile: { file: string; sizeMb: number; triangles: number };
}

export interface GeneratedManifest {
  generatedAt: string;
  artifacts: Record<string, ArtifactBuildEntry>;
  reunionAlignment: {
    bodyId: string;
    lidId: string;
    closedLidPosition: [number, number, number];
    explodedDeltaY: number;
    combinedHeightClosed: number;
  };
}
