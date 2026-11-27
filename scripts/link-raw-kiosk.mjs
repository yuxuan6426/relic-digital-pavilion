import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const RAW_DIRS = [
  '17-bronze-vessel-lid',
  '18-bronze-gui-vessel',
  '19-porcelain-vessel',
  '20-bronze-vase',
  '21-dragon-relief-wall'
];

const shouldCopy = process.argv.includes('--copy');

if (!fs.existsSync(DIST)) {
  console.error('请先运行 npm run build 生成 dist 目录');
  process.exit(1);
}

for (const dir of RAW_DIRS) {
  const src = path.join(ROOT, dir);
  const dest = path.join(DIST, dir);
  if (!fs.existsSync(src)) continue;
  try {
    const stat = fs.lstatSync(dest);
    if (stat.isSymbolicLink()) {
      fs.rmSync(dest, { recursive: true, force: true });
    } else if (fs.existsSync(dest)) {
      continue;
    }
  } catch {
    // dest does not exist yet
  }

  if (shouldCopy) {
    fs.cpSync(src, dest, { recursive: true });
    console.log(`  ✓ [Copied] dist/${dir}`);
  } else {
    // Windows directory junction requires no admin privileges and takes 0 extra disk space
    fs.symlinkSync(src, dest, process.platform === 'win32' ? 'junction' : 'dir');
    console.log(`  ✓ [Linked 0-byte Junction] dist/${dir} -> ../${dir}`);
  }
}

console.log('✅ 展馆离线大屏原片 8K 资源目录已挂载至 dist/');
