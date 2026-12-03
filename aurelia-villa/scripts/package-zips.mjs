import fs from 'node:fs';
import path from 'node:path';
import archiver from 'archiver';

const root = process.cwd();

function createZip(outPath, setupFn) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      console.log(`Created ${path.basename(outPath)} (${(archive.pointer() / 1024).toFixed(1)} KB)`);
      resolve();
    });
    archive.on('error', reject);
    archive.pipe(output);
    setupFn(archive);
    archive.finalize();
  });
}

async function main() {
  const distDir = path.join(root, 'dist');
  if (!fs.existsSync(distDir)) {
    throw new Error('dist/ directory not found. Run npm run build first.');
  }

  // Copy THIRD-PARTY-NOTICES.txt into dist/
  fs.copyFileSync(path.join(root, 'THIRD-PARTY-NOTICES.txt'), path.join(distDir, 'THIRD-PARTY-NOTICES.txt'));

  // 1. Deployment ZIP (index.html at root)
  await createZip(path.join(root, 'aurelia-villa-deployment.zip'), (archive) => {
    archive.directory(distDir, false);
  });

  // 2. Editable Source ZIP
  await createZip(path.join(root, 'aurelia-villa-editable-source.zip'), (archive) => {
    for (const dir of ['src', 'public', 'tests', 'docs', 'scripts']) {
      const full = path.join(root, dir);
      if (fs.existsSync(full)) archive.directory(full, dir);
    }
    for (const file of [
      'index.html',
      'package.json',
      'package-lock.json',
      'tsconfig.json',
      'vite.config.ts',
      'tailwind.config.js',
      'postcss.config.js',
      'README.md',
      'PROGRESS.md',
      'THIRD-PARTY-NOTICES.txt',
    ]) {
      const full = path.join(root, file);
      if (fs.existsSync(full)) archive.file(full, { name: file });
    }
  });

  // 3. Reusable Template ZIP
  await createZip(path.join(root, 'aurelia-villa-template.zip'), (archive) => {
    archive.directory(path.join(root, 'src', 'engine'), 'src/engine');
    archive.directory(path.join(root, 'src', 'schemas'), 'src/schemas');
    archive.directory(path.join(root, 'src', 'types'), 'src/types');
    archive.directory(path.join(root, 'src', 'viewer'), 'src/viewer');
    archive.directory(path.join(root, 'src', 'components'), 'src/components');
    archive.directory(path.join(root, 'src', 'store'), 'src/store');
    archive.directory(path.join(root, 'src', 'utils'), 'src/utils');
    archive.directory(path.join(root, 'public', 'projects'), 'public/projects');
    archive.file(path.join(root, 'package.json'), { name: 'package.json' });
    archive.file(path.join(root, 'THIRD-PARTY-NOTICES.txt'), { name: 'THIRD-PARTY-NOTICES.txt' });
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
