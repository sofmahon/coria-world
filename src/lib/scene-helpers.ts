// Shared helpers for working with scene content.
// Imported by scene pages, the audio player, the manifest, latest, latest.json, RSS.
// Single point of truth so storage changes (e.g., moving audio to R2) only touch one file.

export interface SceneData {
  number: number;
  title: string;
  soundtrack?: string;
  soundtrack_url?: string;
  soundtrack_file?: string;
  untitled?: boolean;
}

/**
 * Returns the resolvable URL for a scene's soundtrack, or null if none is set.
 * Prefers soundtrack_url (R2-hosted, full URL) over soundtrack_file (legacy
 * /public/audio/ in-repo pattern).
 */
export function getSoundtrackUrl(scene: { data: SceneData }): string | null {
  const { soundtrack_url, soundtrack_file } = scene.data;
  if (soundtrack_url) return soundtrack_url;
  if (soundtrack_file) return `/audio/${soundtrack_file}`;
  return null;
}

/**
 * Returns the full canonical URL (including coria.world host) for a scene's
 * soundtrack, or null if none is set. Used for manifest.json, latest.json,
 * RSS feed, and any other place that needs an absolute URL.
 */
export function getSoundtrackCanonicalUrl(scene: { data: SceneData }): string | null {
  const relative = getSoundtrackUrl(scene);
  if (!relative) return null;
  if (relative.startsWith('http://') || relative.startsWith('https://')) return relative;
  return `https://coria.world${relative}`;
}
