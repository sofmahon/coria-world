// Shared helpers for working with scene content.
// Imported by scene pages, the audio player, the manifest, latest, latest.json, RSS.
// Single point of truth so storage changes (e.g., moving audio to R2) only touch one file.

export interface SceneData {
  number: number;
  title: string;
  soundtrack?: string;
  soundtrack_url?: string;
  soundtrack_file?: string;
  spotify_url?: string;
  untitled?: boolean;
}

/**
 * Sentinel string that marks a scene's body as still a placeholder — Sof
 * hasn't written the real prose yet. Every placeholder scene stub carries
 * this exact phrase in its body (inherited from the initial site scaffold).
 *
 * If a scene is ever written where this phrase would legitimately appear in
 * the prose itself (seems unlikely — the phrase is self-describing filler
 * language), change the sentinel here and update every scene stub body in
 * one pass. Gardener Claude task.
 */
export const PLACEHOLDER_PROSE_SENTINEL = 'Replace with real prose';

/**
 * True when a scene has real prose published — i.e., Sof has replaced the
 * placeholder body with actual writing. False for `untitled: true` scenes
 * (name not yet picked) AND for scenes whose body still contains the
 * placeholder sentinel.
 *
 * Use this across every agent-facing surface that reports "published" state
 * (latest.astro, latest.json.ts, manifest.json.ts, rss.xml.ts). Agents
 * encountering "9 published scenes" that all turn out to carry placeholder
 * text is worse than agents seeing "0 published, 12 planned" honestly.
 *
 * Requires body access — the Astro 5 glob loader exposes `.body` on each
 * entry (raw markdown). A scene missing a body (shouldn't happen) is
 * treated as unpublished.
 */
export function isScenePublished(
  scene: { data: SceneData; body?: string }
): boolean {
  if (scene.data.untitled) return false;
  const body = (scene.body ?? '').trim();
  if (!body) return false;
  if (body.includes(PLACEHOLDER_PROSE_SENTINEL)) return false;
  return true;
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

/**
 * Returns the Spotify embed URL for a scene's spotify_url, or null if not
 * set. Converts a share URL like
 *   https://open.spotify.com/track/abc123?si=xxx
 * into the embeddable form
 *   https://open.spotify.com/embed/track/abc123
 * Handles track, album, and playlist URLs. Returns null for any URL that
 * doesn't match the expected Spotify share shape (defensive: if someone
 * pastes a non-Spotify URL into the field, we silently render no embed
 * rather than a broken iframe).
 */
export function getSpotifyEmbedUrl(scene: { data: SceneData }): string | null {
  const url = scene.data.spotify_url;
  if (!url) return null;
  const m = url.match(/open\.spotify\.com\/(track|album|playlist)\/([a-zA-Z0-9]+)/);
  if (!m) return null;
  const [, kind, id] = m;
  return `https://open.spotify.com/embed/${kind}/${id}`;
}
