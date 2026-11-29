export interface PersistentPreferences {
  muted: boolean;
  touchEnabled: boolean | null;
  cameraPresetIndex: number;
}

export interface PersistentSaveProfile {
  version: 1;
  unlockedChapters: number[];
  completedChapters: number[];
  bucketCompletedIds: string[];
  discoveredCosySpots: string[];
  bestChaosScore: number;
  bestHeistSeconds: number | null;
  preferences: PersistentPreferences;
}

const SAVE_KEY = 'binzie_save_v1';
const LEGACY_KEYS = ['binzie_progress', 'brownie_save', 'binzie_bucket_list'];

const DEFAULT_PROFILE: PersistentSaveProfile = {
  version: 1,
  unlockedChapters: [1, 7, 8],
  completedChapters: [],
  bucketCompletedIds: [],
  discoveredCosySpots: [],
  bestChaosScore: 0,
  bestHeistSeconds: null,
  preferences: {
    muted: false,
    touchEnabled: null,
    cameraPresetIndex: 0,
  },
};

function safeStorageGet(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore quota / privacy mode storage restrictions
  }
}

function uniqueSortedNumbers(vals: unknown, floorSet: number[]): number[] {
  const out = new Set<number>(floorSet);
  if (Array.isArray(vals)) {
    for (const v of vals) {
      if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 8) {
        out.add(v);
      }
    }
  }
  return Array.from(out).sort((a, b) => a - b);
}

function uniqueStrings(vals: unknown): string[] {
  if (!Array.isArray(vals)) return [];
  const out = new Set<string>();
  for (const v of vals) {
    if (typeof v === 'string' && v.length > 0) out.add(v);
  }
  return Array.from(out);
}

function normalizeProfile(raw: unknown): PersistentSaveProfile {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PROFILE, preferences: { ...DEFAULT_PROFILE.preferences } };
  }
  const r = raw as Record<string, unknown>;
  const prefsRaw = (r.preferences && typeof r.preferences === 'object' ? r.preferences : {}) as Record<
    string,
    unknown
  >;

  const cameraPresetIndex =
    typeof prefsRaw.cameraPresetIndex === 'number' &&
    prefsRaw.cameraPresetIndex >= 0 &&
    prefsRaw.cameraPresetIndex <= 2
      ? Math.floor(prefsRaw.cameraPresetIndex)
      : 0;

  return {
    version: 1,
    unlockedChapters: uniqueSortedNumbers(r.unlockedChapters, [1, 7, 8]),
    completedChapters: uniqueSortedNumbers(r.completedChapters, []),
    bucketCompletedIds: uniqueStrings(r.bucketCompletedIds),
    discoveredCosySpots: uniqueStrings(r.discoveredCosySpots),
    bestChaosScore: typeof r.bestChaosScore === 'number' && r.bestChaosScore >= 0 ? r.bestChaosScore : 0,
    bestHeistSeconds:
      typeof r.bestHeistSeconds === 'number' && r.bestHeistSeconds > 0 ? r.bestHeistSeconds : null,
    preferences: {
      muted: Boolean(prefsRaw.muted),
      touchEnabled: typeof prefsRaw.touchEnabled === 'boolean' ? prefsRaw.touchEnabled : null,
      cameraPresetIndex,
    },
  };
}

export class SaveManager {
  private profile: PersistentSaveProfile;

  constructor() {
    this.profile = this.loadOrMigrate();
  }

  private loadOrMigrate(): PersistentSaveProfile {
    const existingRaw = safeStorageGet(SAVE_KEY);
    if (existingRaw) {
      try {
        return normalizeProfile(JSON.parse(existingRaw));
      } catch {
        // Backup corrupt blob non-destructively before returning clean profile
        safeStorageSet(`${SAVE_KEY}_corrupt_backup`, existingRaw);
        return normalizeProfile(null);
      }
    }

    // Safe migration: scan legacy keys without deleting them
    const migrated = normalizeProfile(null);
    for (const legacyKey of LEGACY_KEYS) {
      const raw = safeStorageGet(legacyKey);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if (Array.isArray(parsed.bucketCompletedIds)) {
          migrated.bucketCompletedIds = uniqueStrings([
            ...migrated.bucketCompletedIds,
            ...parsed.bucketCompletedIds,
          ]);
        } else if (Array.isArray(parsed)) {
          migrated.bucketCompletedIds = uniqueStrings([...migrated.bucketCompletedIds, ...parsed]);
        }
        if (typeof parsed.bestChaosScore === 'number') {
          migrated.bestChaosScore = Math.max(migrated.bestChaosScore, parsed.bestChaosScore);
        }
      } catch {
        // Ignore unparseable legacy payload
      }
    }
    this.save(migrated);
    return migrated;
  }

  private save(next: PersistentSaveProfile = this.profile): void {
    this.profile = next;
    safeStorageSet(SAVE_KEY, JSON.stringify(next));
  }

  public getProfile(): PersistentSaveProfile {
    return this.profile;
  }

  public recordBucketChallenges(bucketMap: Record<string, boolean>): void {
    const merged = new Set(this.profile.bucketCompletedIds);
    let changed = false;
    for (const [id, done] of Object.entries(bucketMap)) {
      if (done && !merged.has(id)) {
        merged.add(id);
        changed = true;
      }
    }
    if (changed) {
      this.profile.bucketCompletedIds = Array.from(merged);
      this.save();
    }
  }

  public recordCosySpot(spotId: string): void {
    if (!spotId || this.profile.discoveredCosySpots.includes(spotId)) return;
    this.profile.discoveredCosySpots = [...this.profile.discoveredCosySpots, spotId];
    this.save();
  }

  public recordRunOutcome(chaosScore: number, elapsedSeconds: number, completedHeist: boolean): void {
    let changed = false;
    if (chaosScore > this.profile.bestChaosScore) {
      this.profile.bestChaosScore = chaosScore;
      changed = true;
    }
    if (
      completedHeist &&
      elapsedSeconds > 0 &&
      (this.profile.bestHeistSeconds === null || elapsedSeconds < this.profile.bestHeistSeconds)
    ) {
      this.profile.bestHeistSeconds = Math.round(elapsedSeconds);
      changed = true;
    }
    if (changed) this.save();
  }

  public updatePreferences(patch: Partial<PersistentPreferences>): void {
    this.profile.preferences = { ...this.profile.preferences, ...patch };
    this.save();
  }
}
