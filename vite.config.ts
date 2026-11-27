import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import { RELICS } from './src/data/relics';

function hasOriginalModels(): boolean {
  return RELICS.every(({ rawAsset }) => {
    const files = [
      rawAsset.objUrl,
      rawAsset.baseColorUrl,
      rawAsset.normalUrl,
      rawAsset.bumpUrl,
      rawAsset.roughnessUrl,
      rawAsset.metalnessUrl,
      rawAsset.occlusionUrl
    ];
    return files.every((file) => !file || existsSync(new URL(file, import.meta.url)));
  });
}

export default defineConfig(({ command, mode }) => {
  const showOriginalModels = (command === 'serve' || mode === 'kiosk') && hasOriginalModels();
  if (command === 'build' && mode === 'kiosk' && !showOriginalModels) {
    throw new Error('缺少原片资源。请先运行 npm run fetch:assets。');
  }

  return {
    base: './',
    plugins: [{
      name: 'original-model-availability',
      transformIndexHtml(html) {
        return showOriginalModels
          ? html
          : html.replace('id="btn-raw-8k"', 'id="btn-raw-8k" hidden style="display:none"');
      }
    }],
    server: {
      host: '0.0.0.0',
      port: 5173
    },
    preview: {
      host: '0.0.0.0',
      port: 4173
    },
    build: {
      target: 'es2022',
      outDir: 'dist',
      assetsInlineLimit: 4096,
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three']
          }
        }
      }
    }
  };
});
