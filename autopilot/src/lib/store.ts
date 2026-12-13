import { promises as fs } from 'fs';
import path from 'path';
import { AppState } from '@/types/autopilot';
import { buildSeedState } from './seed';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

export async function readStore(): Promise<AppState> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    return JSON.parse(raw) as AppState;
  } catch {
    const initial = buildSeedState('aarav_day18');
    await writeStore(initial);
    return initial;
  }
}

export async function writeStore(state: AppState): Promise<AppState> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(state, null, 2), 'utf8');
  return state;
}

export async function updateStore(updater: (prev: AppState) => AppState): Promise<AppState> {
  const prev = await readStore();
  const next = updater(prev);
  return writeStore(next);
}
