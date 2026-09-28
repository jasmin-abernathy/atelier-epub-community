/**
 * Storage factory + public exports (mobile-sync Phase 2/3).
 *
 * Components import `getStorage()` and use the returned
 * `IStorageService`. The factory resolves the EFFECTIVE backend on every
 * call (cheap — it just picks between two module singletons):
 *
 *   1. An explicit mode wins: persisted
 *      `localStorage["bibliogon.storage_mode"]` then build-time
 *      `VITE_STORAGE_MODE` (used by tests / forced builds).
 *   2. Otherwise AUTO: when offline capability is enabled (a book was
 *      taken offline, C3) AND the backend is currently unreachable, use
 *      DexieStorage; in every other case use ApiStorage.
 *
 * Atelier EPUB reliability rule: DexieStorage is available synchronously.
 * The product is local-first, so an explicit `dexie` mode must never leak
 * its first call to ApiStorage while a dynamic import is still loading.
 * This intentionally trades a small bundle-size cost for deterministic,
 * backendless behaviour on static deployments.
 */

import { apiStorage } from "./api-storage";
import { connectivity, isOfflineEnabled } from "./connectivity";
import { dexieStorage } from "./dexie-storage";
import { makeQueueingStorage } from "./sync-queue";
import type { IStorageService, StorageMode } from "./types";

export type { IStorageService, StorageMode } from "./types";
export {
  connectivity,
  isOfflineEnabled,
  setOfflineEnabled,
} from "./connectivity";

const STORAGE_MODE_KEY = "bibliogon.storage_mode";

function isStorageMode(value: unknown): value is StorageMode {
  return value === "api" || value === "dexie";
}

/** An explicitly-chosen mode (persisted or build-time), or null. */
export function readPersistedStorageMode(): StorageMode | null {
  try {
    const raw = localStorage.getItem(STORAGE_MODE_KEY);
    return isStorageMode(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function setPersistedStorageMode(mode: StorageMode): void {
  try {
    localStorage.setItem(STORAGE_MODE_KEY, mode);
  } catch {
    /* localStorage unavailable — no-op */
  }
}

function readBuildTimeMode(): StorageMode | null {
  const raw = import.meta.env.VITE_STORAGE_MODE as string | undefined;
  return isStorageMode(raw) ? raw : null;
}

/** An explicit override if one is set, else null (→ auto). */
export function explicitStorageMode(): StorageMode | null {
  return readPersistedStorageMode() ?? readBuildTimeMode();
}

/** The mode that should be active right now (explicit override, else
 *  auto from offline-capability + connectivity). */
export function resolveStorageMode(): StorageMode {
  const explicit = explicitStorageMode();
  if (explicit) return explicit;
  if (isOfflineEnabled() && !connectivity.isOnline()) return "dexie";
  return "api";
}

// --- deterministic DexieStorage -------------------------------------------

const dexieRef: IStorageService = makeQueueingStorage(dexieStorage);

/**
 * Compatibility helper for callers that previously preloaded Dexie lazily.
 * Atelier EPUB keeps the same async contract, but the instance is already
 * available synchronously.
 */
export async function ensureDexieStorageLoaded(): Promise<IStorageService> {
  return dexieRef;
}

/** The active storage service for the current effective mode. */
export function getStorage(): IStorageService {
  return resolveStorageMode() === "dexie" ? dexieRef : apiStorage;
}

/**
 * Test compatibility hook. The storage singleton itself is eager and does
 * not carry loader state anymore; database-reset helpers live in the Dexie
 * module where they belong.
 */
export function __resetStorageForTests(): void {
  // No lazy-loader state to reset.
}
