import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'models');
const DATA_OUT = path.join(ROOT, 'src', 'data', 'generated-bounds.json');
const CACHE_DIR = path.join(os.tmpdir(), 'relic-pbr-webp-cache');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(DATA_OUT), { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

function resolvePythonWithPillow() {
  const candidates = process.env.RELIC_PYTHON ? [process.env.RELIC_PYTHON] : ['python3', 'python'];

  for (const python of candidates) {
    try {
      execFileSync(python, ['-c', 'import PIL, numpy'], { stdio: 'ignore' });
      return python;
    } catch {
      // Try the next interpreter on PATH.
    }
  }

  throw new Error('需要安装 Pillow 和 NumPy 的 Python 3。可通过 RELIC_PYTHON 指定解释器。');
}

const ARTIFACT_JOBS = [
  {
    id: 'lei-body',
    folder: '20-bronze-vase',
    obj: 'MC.obj',
    scale: 0.024,
    rotateY: 0,
    pedestalLift: 0,
    hdTargetTris: 130000,
    mobileTargetTris: 36000,
    textures: {
      baseColor: 'tex/MC_440_Vase_Lei_1x8k_basecolor_subdiv.jpg',
      bump: 'tex/MC_440_Vase_Lei_1x8k_bump_subdiv.jpg',
      bumpStrength: 2.6,
      occlusion: 'tex/MC_440_Vase_Lei_1x8k_occlusion_subdiv.jpg',
      roughness: 'tex/MC_440_Vase_Lei_1x8k_roughness_subdiv.jpg',
      metalness: 'tex/MC_440_Vase_Lei_1x8k_metalness_subdiv.jpg'
    },
    pbrFactors: { metallic: 1.0, roughness: 1.0 },
    hotspotProbes: [
      { id: 'lei-shoulder-handles', target: [0.68, 0.96, 0.08] },
      { id: 'lei-belly-taotie', target: [0.0, 0.76, 0.62] },
      { id: 'lei-lower-loop', target: [0.02, 0.34, 0.52] }
    ]
  },
  {
    id: 'lei-lid',
    folder: '17-bronze-vessel-lid',
    obj: 'MC440.obj',
    scale: 0.024,
    rotateY: 0,
    pedestalLift: 0,
    hdTargetTris: 120000,
    mobileTargetTris: 32000,
    textures: {
      baseColor: 'tex/MC440_Couvercle_du_Vase_Lei_8k_basecolor_s.jpg',
      bump: 'tex/MC440_Couvercle_du_Vase_Lei_8k_bump_subdiv.jpg',
      bumpStrength: 2.6,
      occlusion: 'tex/MC440_Couvercle_du_Vase_Lei_8k_occlusion_s.jpg',
      roughness: 'tex/MC440_Couvercle_du_Vase_Lei_8k_roughness_s.jpg',
      metalness: 'tex/MC440_Couvercle_du_Vase_Lei_8k_metalness_s.jpg'
    },
    pbrFactors: { metallic: 1.0, roughness: 1.0 },
    hotspotProbes: [
      { id: 'lid-knob-top', target: [0.0, 0.85, 0.06] },
      { id: 'lid-dome-whorl', target: [0.16, 0.42, 0.24] },
      { id: 'lid-rim-flange', target: [-0.28, 0.10, 0.28] }
    ]
  },
  {
    id: 'shang-yu',
    folder: '18-bronze-gui-vessel',
    obj: 'yu_chinese_food_vessel_obj.obj',
    scale: 0.028,
    rotateY: 0,
    pedestalLift: 0,
    hdTargetTris: 64000,
    mobileTargetTris: 32000,
    textures: {
      baseColor: 'tex/150625_mia337_000833_100_64Kfaces_OBJ3.jpeg',
      normal: 'tex/150625_mia337_000833_100_64Kfaces_OBJ3_Nor.jpg',
      specularToOrm: 'tex/150625_mia337_000833_100_64Kfaces_OBJ3_Spe.jpg',
      specMode: 'bronze'
    },
    pbrFactors: { metallic: 1.0, roughness: 1.0 },
    hotspotProbes: [
      { id: 'yu-taotie-eyes', target: [0.0, 0.54, 0.55] },
      { id: 'yu-flared-handles', target: [0.68, 0.66, 0.02] },
      { id: 'yu-ring-foot', target: [0.18, 0.16, 0.42] }
    ]
  },
  {
    id: 'kalong-vase',
    folder: '19-porcelain-vessel',
    obj: '190521.obj',
    scale: 0.032,
    rotateY: 0,
    pedestalLift: 0,
    hdTargetTris: 64000,
    mobileTargetTris: 32000,
    textures: {
      baseColor: 'tex/190521_mia337_127611_100_64Kmesh_OBJ.jpeg',
      specularToOrm: 'tex/190521_mia337_127611_100_64Kmesh_Specular.jpeg',
      specMode: 'ceramic'
    },
    pbrFactors: { metallic: 0.04, roughness: 1.0 },
    hotspotProbes: [
      { id: 'vase-underglaze-fish', target: [0.04, 0.56, 0.42] },
      { id: 'vase-lug-ears', target: [0.28, 0.88, 0.06] },
      { id: 'vase-raincloud-glaze', target: [-0.24, 0.46, -0.32] }
    ]
  },
  {
    id: 'dragon-wall',
    folder: '21-dragon-relief-wall',
    obj: 'degon_circle_reuv.obj',
    scale: 0.030,
    rotateY: Math.PI, // Flip -Z relief normals to face +Z viewer
    pedestalLift: 0.08,
    hdTargetTris: 76000,
    mobileTargetTris: 34000,
    textures: {
      baseColor: 'tex/degon_circle_reuv_u1_c.jpg',
      bump: 'tex/degon_circle_reuv_u1_bump.jpeg',
      bumpStrength: 3.2,
      specularToOrm: 'tex/degon_circle_reuv_u1_metal.jpeg',
      specMode: 'glazed-relief'
    },
    pbrFactors: { metallic: 1.0, roughness: 1.0 },
    hotspotProbes: [
      { id: 'dragon-head-pearl', target: [-0.04, 0.78, 0.16] },
      { id: 'dragon-coiled-scales', target: [0.28, 0.58, 0.14] },
      { id: 'dragon-cloud-border', target: [-0.46, 0.44, 0.12] }
    ]
  }
];

async function parseObjNormalized(objPath, { scale, rotateY, pedestalLift }) {
  const rawV = [];
  const rawVt = [];
  const rawVn = [];

  const vertMap = new Map();
  const outPos = [];
  const outUv = [];
  const outNorm = [];
  const outIndices = [];

  const rl = readline.createInterface({
    input: fs.createReadStream(objPath, { highWaterMark: 1024 * 1024 }),
    crlfDelay: Infinity
  });

  const cosY = Math.cos(rotateY);
  const sinY = Math.sin(rotateY);

  for await (const line of rl) {
    if (line.length < 3) continue;
    const c0 = line.charCodeAt(0);
    const c1 = line.charCodeAt(1);

    if (c0 === 118) {
      if (c1 === 32) {
        const parts = line.trim().split(/\s+/);
        const x = parseFloat(parts[1]);
        const y = parseFloat(parts[2]);
        const z = parseFloat(parts[3]);
        const rx = x * cosY + z * sinY;
        const rz = -x * sinY + z * cosY;
        rawV.push(rx * scale, y * scale, rz * scale);
      } else if (c1 === 116) {
        const parts = line.trim().split(/\s+/);
        const u = parseFloat(parts[1]);
        const v = 1.0 - parseFloat(parts[2]); // Flip V for glTF top-left origin
        rawVt.push(u, v);
      } else if (c1 === 110) {
        const parts = line.trim().split(/\s+/);
        const nx = parseFloat(parts[1]);
        const ny = parseFloat(parts[2]);
        const nz = parseFloat(parts[3]);
        const rnx = nx * cosY + nz * sinY;
        const rnz = -nx * sinY + nz * cosY;
        const len = Math.hypot(rnx, ny, rnz) || 1;
        rawVn.push(rnx / len, ny / len, rnz / len);
      }
    } else if (c0 === 102 && c1 === 32) {
      const parts = line.trim().split(/\s+/);
      const faceVerts = [];
      for (let i = 1; i < parts.length; i++) {
        const token = parts[i];
        let idx = vertMap.get(token);
        if (idx === undefined) {
          const segs = token.split('/');
          const vi = (parseInt(segs[0], 10) - 1) * 3;
          const vti = segs[1] ? (parseInt(segs[1], 10) - 1) * 2 : -1;
          const vni = segs[2] ? (parseInt(segs[2], 10) - 1) * 3 : -1;

          idx = outPos.length / 3;
          vertMap.set(token, idx);

          outPos.push(rawV[vi] || 0, rawV[vi + 1] || 0, rawV[vi + 2] || 0);
          if (vti >= 0 && vti + 1 < rawVt.length) {
            outUv.push(rawVt[vti], rawVt[vti + 1]);
          } else {
            outUv.push(0, 0);
          }
          if (vni >= 0 && vni + 2 < rawVn.length) {
            outNorm.push(rawVn[vni], rawVn[vni + 1], rawVn[vni + 2]);
          } else {
            outNorm.push(0, 1, 0);
          }
        }
        faceVerts.push(idx);
      }
      for (let i = 1; i + 1 < faceVerts.length; i++) {
        outIndices.push(faceVerts[0], faceVerts[i], faceVerts[i + 1]);
      }
    }
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < outPos.length; i += 3) {
    const x = outPos[i], y = outPos[i + 1], z = outPos[i + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  const centerX = (minX + maxX) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;
  const shiftY = -minY + pedestalLift;

  const positions = new Float32Array(outPos.length);
  for (let i = 0; i < outPos.length; i += 3) {
    positions[i] = outPos[i] - centerX;
    positions[i + 1] = outPos[i + 1] + shiftY;
    positions[i + 2] = outPos[i + 2] - centerZ;
  }

  const bounds = {
    min: [+(minX - centerX).toFixed(4), +pedestalLift.toFixed(4), +(minZ - centerZ).toFixed(4)],
    max: [+(maxX - centerX).toFixed(4), +(maxY + shiftY).toFixed(4), +(maxZ - centerZ).toFixed(4)],
    size: [+(maxX - minX).toFixed(4), +(maxY - minY).toFixed(4), +(maxZ - minZ).toFixed(4)],
    rawCenterXZ: [+centerX.toFixed(4), +centerZ.toFixed(4)],
    rawMinMaxY: [+minY.toFixed(4), +maxY.toFixed(4)]
  };

  return {
    positions,
    normals: new Float32Array(outNorm),
    uvs: new Float32Array(outUv),
    indices: new Uint32Array(outIndices),
    bounds
  };
}

function decimateAndCompact(geometry, targetTris, targetError) {
  const currentTris = geometry.indices.length / 3;
  let indices = geometry.indices;

  if (targetTris < currentTris * 0.96) {
    const targetIndexCount = Math.max(300, Math.floor(targetTris) * 3);
    const [simplified] = MeshoptSimplifier.simplify(
      geometry.indices,
      geometry.positions,
      3,
      targetIndexCount,
      targetError,
      ['LockBorder']
    );
    indices = simplified;
  }

  // Compact unreferenced vertices after simplification
  const vCount = geometry.positions.length / 3;
  const remap = new Int32Array(vCount).fill(-1);
  let nextVert = 0;
  const newIndices = new Uint32Array(indices.length);

  for (let i = 0; i < indices.length; i++) {
    const oldV = indices[i];
    let mapped = remap[oldV];
    if (mapped === -1) {
      mapped = nextVert++;
      remap[oldV] = mapped;
    }
    newIndices[i] = mapped;
  }

  const newPos = new Float32Array(nextVert * 3);
  const newNorm = new Float32Array(nextVert * 3);
  const newUv = new Float32Array(nextVert * 2);

  for (let oldV = 0; oldV < vCount; oldV++) {
    const mapped = remap[oldV];
    if (mapped === -1) continue;
    newPos[mapped * 3] = geometry.positions[oldV * 3];
    newPos[mapped * 3 + 1] = geometry.positions[oldV * 3 + 1];
    newPos[mapped * 3 + 2] = geometry.positions[oldV * 3 + 2];

    newNorm[mapped * 3] = geometry.normals[oldV * 3];
    newNorm[mapped * 3 + 1] = geometry.normals[oldV * 3 + 1];
    newNorm[mapped * 3 + 2] = geometry.normals[oldV * 3 + 2];

    newUv[mapped * 2] = geometry.uvs[oldV * 2];
    newUv[mapped * 2 + 1] = geometry.uvs[oldV * 2 + 1];
  }

  return {
    positions: newPos,
    normals: newNorm,
    uvs: newUv,
    indices: nextVert < 65535 ? new Uint16Array(newIndices) : newIndices
  };
}

function sampleSurfaceHotspots(positions, normals, probes) {
  const results = {};
  const vCount = positions.length / 3;
  for (const probe of probes) {
    const [tx, ty, tz] = probe.target;
    const outLen = Math.hypot(tx, tz) || 1;
    const dirX = tx / outLen;
    const dirZ = tz / outLen;
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i < vCount; i++) {
      const idx = i * 3;
      // Prefer exterior wall vertices whose normal faces outward
      if (outLen > 0.12) {
        const outwardDot = normals[idx] * dirX + normals[idx + 2] * dirZ;
        if (outwardDot < 0.15) continue;
      }
      const dx = positions[idx] - tx;
      const dy = positions[idx + 1] - ty;
      const dz = positions[idx + 2] - tz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
    const px = positions[bestIdx];
    const py = positions[bestIdx + 1];
    const pz = positions[bestIdx + 2];
    let nx = normals[bestIdx];
    let ny = normals[bestIdx + 1];
    let nz = normals[bestIdx + 2];
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen; ny /= nLen; nz /= nLen;

    results[probe.id] = {
      position: [+px.toFixed(4), +py.toFixed(4), +pz.toFixed(4)],
      normal: [+nx.toFixed(4), +ny.toFixed(4), +nz.toFixed(4)]
    };
  }
  return results;
}

async function exportTierGlb({ id, tier, meshData, texFiles, pbrFactors, io }) {
  const doc = new Document();
  doc.createExtension(EXTTextureWebP).setRequired(true);

  const buffer = doc.createBuffer();
  const posAcc = doc.createAccessor('POSITION').setType('VEC3').setArray(meshData.positions).setBuffer(buffer);
  const normAcc = doc.createAccessor('NORMAL').setType('VEC3').setArray(meshData.normals).setBuffer(buffer);
  const uvAcc = doc.createAccessor('TEXCOORD_0').setType('VEC2').setArray(meshData.uvs).setBuffer(buffer);
  const idxAcc = doc.createAccessor('INDICES').setType('SCALAR').setArray(meshData.indices).setBuffer(buffer);

  const mat = doc.createMaterial(`${id}-mat`)
    .setBaseColorFactor([1, 1, 1, 1])
    .setMetallicFactor(pbrFactors.metallic)
    .setRoughnessFactor(pbrFactors.roughness)
    .setDoubleSided(false);

  const baseTex = doc.createTexture(`${id}-baseColor`)
    .setMimeType('image/webp')
    .setImage(fs.readFileSync(texFiles.base));
  mat.setBaseColorTexture(baseTex);

  if (texFiles.norm && fs.existsSync(texFiles.norm)) {
    const normTex = doc.createTexture(`${id}-normal`)
      .setMimeType('image/webp')
      .setImage(fs.readFileSync(texFiles.norm));
    mat.setNormalTexture(normTex);
    mat.setNormalScale(tier === 'hd' ? 1.05 : 0.95);
  }

  if (texFiles.orm && fs.existsSync(texFiles.orm)) {
    const ormTex = doc.createTexture(`${id}-orm`)
      .setMimeType('image/webp')
      .setImage(fs.readFileSync(texFiles.orm));
    mat.setMetallicRoughnessTexture(ormTex);
    mat.setOcclusionTexture(ormTex);
    mat.setOcclusionStrength(0.88);
  }

  const prim = doc.createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setAttribute('TEXCOORD_0', uvAcc)
    .setIndices(idxAcc)
    .setMaterial(mat);

  const mesh = doc.createMesh(id).addPrimitive(prim);
  const node = doc.createNode(id).setMesh(mesh);
  doc.createScene('Scene').addChild(node);

  const outPath = path.join(OUT_DIR, `${id}-${tier}.glb`);
  await io.write(outPath, doc);
  const sizeMb = +(fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  const tris = Math.round(meshData.indices.length / 3);
  console.log(`  ✓ [${tier.toUpperCase()}] ${path.basename(outPath)} -> ${sizeMb} MB (${tris.toLocaleString()} tris)`);
  return { file: `models/${id}-${tier}.glb`, sizeMb, triangles: tris };
}

async function main() {
  console.log('=== 启动「吉金·窑火·瑞兽」离线双精度 PBR/GLB 资产管线 ===');
  await MeshoptSimplifier.ready;

  const python = resolvePythonWithPillow();
  console.log(`▶ 使用 Python 图像处理引擎: ${python}`);

  const texJobSpecPath = path.join(CACHE_DIR, 'tex-jobs.json');
  fs.writeFileSync(
    texJobSpecPath,
    JSON.stringify(
      ARTIFACT_JOBS.map((j) => ({
        id: j.id,
        baseDir: path.join(ROOT, j.folder),
        cacheDir: CACHE_DIR,
        textures: j.textures
      })),
      null,
      2
    ),
    'utf-8'
  );

  execFileSync(python, [path.join(ROOT, 'scripts', 'prepare-textures.py'), texJobSpecPath], {
    stdio: 'inherit'
  });

  const io = new NodeIO().registerExtensions([EXTTextureWebP]);

  const manifest = {
    generatedAt: new Date().toISOString(),
    artifacts: {},
    reunionAlignment: {}
  };

  for (const job of ARTIFACT_JOBS) {
    console.log(`\n▶ 构建三维网格 [${job.id}] (${job.folder}/${job.obj})...`);
    const objPath = path.join(ROOT, job.folder, job.obj);
    const geometry = await parseObjNormalized(objPath, {
      scale: job.scale,
      rotateY: job.rotateY,
      pedestalLift: job.pedestalLift
    });

    const sampledHotspots = sampleSurfaceHotspots(
      geometry.positions,
      geometry.normals,
      job.hotspotProbes
    );

    const hdMesh = decimateAndCompact(geometry, job.hdTargetTris, 0.004);
    const mobMesh = decimateAndCompact(geometry, job.mobileTargetTris, 0.015);

    const hdInfo = await exportTierGlb({
      id: job.id,
      tier: 'hd',
      meshData: hdMesh,
      texFiles: {
        base: path.join(CACHE_DIR, `${job.id}-hd-base.webp`),
        norm: path.join(CACHE_DIR, `${job.id}-hd-norm.webp`),
        orm: path.join(CACHE_DIR, `${job.id}-hd-orm.webp`)
      },
      pbrFactors: job.pbrFactors,
      io
    });

    const mobInfo = await exportTierGlb({
      id: job.id,
      tier: 'mobile',
      meshData: mobMesh,
      texFiles: {
        base: path.join(CACHE_DIR, `${job.id}-mob-base.webp`),
        norm: path.join(CACHE_DIR, `${job.id}-mob-norm.webp`),
        orm: path.join(CACHE_DIR, `${job.id}-mob-orm.webp`)
      },
      pbrFactors: job.pbrFactors,
      io
    });

    manifest.artifacts[job.id] = {
      bounds: geometry.bounds,
      hotspots: sampledHotspots,
      hd: hdInfo,
      mobile: mobInfo
    };
  }

  const bodyBounds = manifest.artifacts['lei-body'].bounds;
  const lidBounds = manifest.artifacts['lei-lid'].bounds;
  const closedLidY = +(bodyBounds.max[1] - 0.048).toFixed(4);
  const explodedDeltaY = 0.52;
  manifest.reunionAlignment = {
    bodyId: 'lei-body',
    lidId: 'lei-lid',
    closedLidPosition: [0, closedLidY, 0],
    explodedDeltaY,
    combinedHeightClosed: +(closedLidY + lidBounds.size[1]).toFixed(4)
  };

  fs.writeFileSync(DATA_OUT, JSON.stringify(manifest, null, 2), 'utf-8');
  console.log(`\n✅ 全部五件馆藏文物双档 GLB 与表面看点坐标清单已生成: ${DATA_OUT}`);
}

main().catch((err) => {
  console.error('❌ 资产管线执行出错:', err);
  process.exit(1);
});
