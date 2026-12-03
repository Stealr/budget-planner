import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const commit = process.env.GITHUB_SHA || git('rev-parse', 'HEAD');
const local = !process.env.GITHUB_ACTIONS;
const version = local ? `${commit}-local-${Date.now()}` : commit;
if (!/^[a-zA-Z0-9.-]+$/.test(version)) throw new Error('Invalid artifact version');
const libs = path.join(root, 'backend/build/libs');
const jars = readdirSync(libs).filter(
  (name) => name.endsWith('.jar') && !name.endsWith('-plain.jar'),
);
if (jars.length !== 1 || !existsSync('frontend/dist/index.html')) {
  throw new Error('Expected exactly one boot JAR and a built frontend');
}
mkdirSync('dist', { recursive: true });
const staging = mkdtempSync(path.join(root, 'dist', '.package-'));
try {
  cpSync('frontend/dist', path.join(staging, 'frontend'), { recursive: true });
  mkdirSync(path.join(staging, 'backend'));
  cpSync(path.join(libs, jars[0]), path.join(staging, 'backend/app.jar'));
  const files = [];
  const collect = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) collect(full);
      else
        files.push({
          path: path.relative(staging, full).split(path.sep).join('/'),
          sha256: createHash('sha256').update(readFileSync(full)).digest('hex'),
        });
    }
  };
  collect(staging);
  writeFileSync(
    path.join(staging, 'manifest.json'),
    JSON.stringify(
      {
        version,
        commit,
        source: local ? 'local-working-tree' : 'github-actions',
        runUrl: local
          ? null
          : `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`,
        files,
      },
      null,
      2,
    ) + '\n',
  );
  const archive = `studbudget-${version}.tar.gz`;
  execFileSync('tar', ['-czf', path.join(root, 'dist', archive), '-C', staging, '.']);
  const checksum = createHash('sha256')
    .update(readFileSync(path.join(root, 'dist', archive)))
    .digest('hex');
  writeFileSync(path.join(root, 'dist', `${archive}.sha256`), `${checksum}  ${archive}\n`);
  process.stdout.write(`dist/${archive}\n`);
} finally {
  rmSync(staging, { recursive: true, force: true });
}
