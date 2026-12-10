import fs from 'node:fs';
import path from 'node:path';

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const EXCLUDED_DIRS = new Set([
  'node_modules',
  '.next',
  '.git',
  '.venv',
  'venv',
  'dist',
  'build',
  'coverage',
]);

function getDirSize(dirPath) {
  let total = 0;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (EXCLUDED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      total += getDirSize(fullPath);
    } else if (entry.isFile()) {
      // Exclude runtime sqlite db files from source size check if desired, or include them—still tiny!
      if (entry.name.endsWith('.db-wal') || entry.name.endsWith('.db-shm')) continue;
      total += fs.statSync(fullPath).size;
    }
  }
  return total;
}

const root = process.cwd();
const bytes = getDirSize(root);
const mb = (bytes / (1024 * 1024)).toFixed(3);

console.log(`FindIt source size (excluding node_modules/.next/.git): ${mb} MB (${bytes} bytes)`);
console.log(`Limit: 10.000 MB (${MAX_BYTES} bytes)`);

if (bytes > MAX_BYTES) {
  console.error(`FAIL: Project source size (${mb} MB) exceeds 10 MB limit!`);
  process.exit(1);
} else {
  console.log('PASS: Project source size is well under the 10 MB limit.');
}
