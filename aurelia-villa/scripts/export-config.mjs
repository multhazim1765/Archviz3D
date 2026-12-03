import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const root = process.cwd();
const outTemp = path.join(root, 'scripts', '.tmp-export.mjs');

await build({
  entryPoints: [path.join(root, 'src', 'config', 'aureliaConfig.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: outTemp,
});

const { AURELIA_CONFIG } = await import(`file://${outTemp.replace(/\\/g, '/')}`);
fs.unlinkSync(outTemp);

const configOutDir = path.join(root, 'public', 'projects', 'aurelia-villa');
fs.mkdirSync(configOutDir, { recursive: true });
fs.writeFileSync(
  path.join(configOutDir, 'house-config.json'),
  JSON.stringify(AURELIA_CONFIG, null, 2),
  'utf8'
);

// Also export prompt.txt from src/data/promptText.ts
const promptTemp = path.join(root, 'scripts', '.tmp-prompt.mjs');
await build({
  entryPoints: [path.join(root, 'src', 'data', 'promptText.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: promptTemp,
});
const { PUBLIC_RECREATION_PROMPT } = await import(`file://${promptTemp.replace(/\\/g, '/')}`);
fs.unlinkSync(promptTemp);

fs.writeFileSync(path.join(root, 'public', 'prompt.txt'), PUBLIC_RECREATION_PROMPT, 'utf8');
console.log('Exported public/projects/aurelia-villa/house-config.json and public/prompt.txt');
