import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Load server/.env when it exists (optional: the app runs fine without it).
const file = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(file)) {
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !line.trimStart().startsWith('#') && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
}
