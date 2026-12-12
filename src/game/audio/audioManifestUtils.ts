import type { AudioManifest, BrownieAudioClip, BrownieAudioSlot } from '../types';

export const AUDIO_SLOTS: readonly BrownieAudioSlot[] = [
  'demand_meow',
  'chirp_ekekek',
  'greeting_trill',
  'purr_loop',
  'grumpy_mumble',
  'zoomies_yowl',
] as const;

export const LOCAL_CLIP_URL_PREFIX = 'local-clip://';

export function createEmptyManifest(): AudioManifest {
  return {
    demand_meow: [],
    chirp_ekekek: [],
    greeting_trill: [],
    purr_loop: [],
    grumpy_mumble: [],
    zoomies_yowl: [],
  };
}

export function isValidAudioSlot(slot: string): slot is BrownieAudioSlot {
  return (AUDIO_SLOTS as readonly string[]).includes(slot);
}

export function buildLocalClipUrl(id: string): string {
  return `${LOCAL_CLIP_URL_PREFIX}${id}`;
}

export function isLocalClipUrl(url: string): boolean {
  return url.startsWith(LOCAL_CLIP_URL_PREFIX);
}

export function extractLocalClipId(url: string): string | null {
  if (!isLocalClipUrl(url)) return null;
  const id = url.slice(LOCAL_CLIP_URL_PREFIX.length).trim();
  return id.length > 0 ? id : null;
}

export function sanitizeClipLabel(label: string | undefined, slot: BrownieAudioSlot): string {
  const cleaned = typeof label === 'string' ? label.trim().slice(0, 60) : '';
  return cleaned.length > 0 ? cleaned : `${slot.replace(/_/g, ' ')} clip`;
}

export function sanitizeTrimRange(
  trimStart: number,
  trimEnd: number | null,
): { trimStart: number; trimEnd: number | null } {
  const safeStart = typeof trimStart === 'number' && Number.isFinite(trimStart) && trimStart >= 0 ? trimStart : 0;
  const safeEnd =
    typeof trimEnd === 'number' && Number.isFinite(trimEnd) && trimEnd > safeStart ? trimEnd : null;
  return { trimStart: safeStart, trimEnd: safeEnd };
}

function isAudioClip(candidate: unknown): candidate is BrownieAudioClip {
  if (!candidate || typeof candidate !== 'object') return false;
  const clip = candidate as Partial<BrownieAudioClip>;
  return (
    typeof clip.id === 'string' &&
    clip.id.length > 0 &&
    typeof clip.slot === 'string' &&
    isValidAudioSlot(clip.slot) &&
    typeof clip.label === 'string' &&
    typeof clip.url === 'string' &&
    clip.url.length > 0
  );
}

export function normalizeManifest(input?: Partial<Record<string, unknown>> | null): AudioManifest {
  const out = createEmptyManifest();
  if (!input || typeof input !== 'object') {
    return out;
  }

  for (const slot of AUDIO_SLOTS) {
    const rawList = input[slot];
    if (!Array.isArray(rawList)) continue;
    const seen = new Set<string>();
    out[slot] = rawList
      .filter(isAudioClip)
      .filter((clip) => {
        if (seen.has(clip.id)) return false;
        seen.add(clip.id);
        return true;
      })
      .map((clip) => {
        const range = sanitizeTrimRange(clip.trimStart, clip.trimEnd ?? null);
        return {
          ...clip,
          slot,
          label: sanitizeClipLabel(clip.label, slot),
          trimStart: range.trimStart,
          trimEnd: range.trimEnd,
        };
      });
  }

  return out;
}

export function mergeManifests(base: AudioManifest, overlay: AudioManifest): AudioManifest {
  const out = createEmptyManifest();
  for (const slot of AUDIO_SLOTS) {
    const combined: BrownieAudioClip[] = [];
    const seenIds = new Set<string>();
    for (const clip of [...(base[slot] || []), ...(overlay[slot] || [])]) {
      if (seenIds.has(clip.id)) continue;
      seenIds.add(clip.id);
      combined.push(clip);
    }
    out[slot] = combined;
  }
  return out;
}

export function countManifestClips(manifest: AudioManifest): number {
  return AUDIO_SLOTS.reduce((sum, slot) => sum + (manifest[slot]?.length ?? 0), 0);
}
