import './styles/main.css';
import manifestData from './data/generated-bounds.json';
import { ExhibitionApp } from './ui/ExhibitionApp';
import type { GeneratedManifest } from './types/relic';

const manifest = manifestData as unknown as GeneratedManifest;

window.addEventListener('DOMContentLoaded', () => {
  new ExhibitionApp(manifest);
});
