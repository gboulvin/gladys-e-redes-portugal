// Tiny persistent state under /data (the only writable volume): which readings
// were already published, so a restart does not duplicate the history.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export function createFileStore(dir = process.env.DATA_DIR ?? '/data') {
  const file = path.join(dir, 'eredes-state.json');
  return {
    async load() {
      try {
        return JSON.parse(await readFile(file, 'utf8'));
      } catch {
        return {};
      }
    },
    async save(state) {
      await mkdir(dir, { recursive: true });
      await writeFile(file, JSON.stringify(state));
    },
  };
}

export function createMemoryStore(initial = {}) {
  let state = initial;
  return {
    async load() {
      return state;
    },
    async save(next) {
      state = next;
    },
  };
}
