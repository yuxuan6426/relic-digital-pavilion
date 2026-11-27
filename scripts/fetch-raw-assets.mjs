import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { link, mkdir, readFile, rm, stat } from 'node:fs/promises';
import { basename, dirname } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const manifest = JSON.parse(await readFile(new URL('./raw-assets.json', import.meta.url), 'utf8'));
const projectRoot = new URL('../', import.meta.url);

async function inspect(path) {
  const info = await stat(path).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (!info) return null;

  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return { bytes: info.size, sha256: hash.digest('hex') };
}

async function restoreAsset(asset) {
  const target = fileURLToPath(new URL(asset.path, projectRoot));
  const matches = (info) => info?.bytes === asset.bytes && info.sha256 === asset.sha256;
  const existing = await inspect(target);
  if (matches(existing)) return;
  if (existing) throw new Error(`本地文件与发布版不同，请先移走文件 / Move the different local file: ${asset.path}`);

  await mkdir(dirname(target), { recursive: true });
  const temporary = `${target}.${randomUUID()}.part`;
  const url = new URL(encodeURIComponent(basename(asset.path)), manifest.release);
  console.log(`Downloading ${asset.path}`);

  try {
    const response = await fetch(url);
    if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}: ${url}`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary, { flags: 'wx' }));

    if (!matches(await inspect(temporary))) throw new Error(`SHA-256 or size mismatch: ${asset.path}`);
    await link(temporary, target).catch(async (error) => {
      if (error.code !== 'EEXIST' || !matches(await inspect(target))) throw error;
    });
  } finally {
    await rm(temporary, { force: true });
  }
}

try {
  for (const asset of manifest.files) await restoreAsset(asset);
  console.log(`Verified ${manifest.files.length} original asset files.`);
} catch (error) {
  console.error(error.cause?.message ?? error.message);
  process.exitCode = 1;
}
