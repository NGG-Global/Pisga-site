import type { Material, Session } from '../data/types';

export type MaterialKind = 'presentation' | 'document' | 'video' | 'link' | 'file';

const KINDS: Record<string, MaterialKind> = {
  ppt: 'presentation', pptx: 'presentation', key: 'presentation',
  pdf: 'document', doc: 'document', docx: 'document', txt: 'document',
  mp4: 'video', mov: 'video', webm: 'video', m4v: 'video',
};

/** Sites whose links are shown as videos. Any other address is shown as a link. */
const VIDEO_HOSTS = ['youtube.com', 'youtu.be', 'vimeo.com'];

/** Largest file the upload form accepts. Supabase may enforce a lower limit of its own. */
export const MAX_UPLOAD_MB = 50;

/** File types offered by the upload form's file picker. */
export const UPLOAD_ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.key,.xls,.xlsx,.txt,.mp4,.mov,.m4v,.webm,.png,.jpg,.jpeg';

function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.toLowerCase().replace(/^(www|m)\./, '');
  } catch {
    return null;
  }
}

/** The kind of a learning material: a link by its address, a file by its extension. */
export function materialKind(material: Pick<Material, 'source' | 'fileExt' | 'url'>): MaterialKind {
  if (material.source === 'link') {
    const host = hostOf(material.url);
    return host && VIDEO_HOSTS.some((h) => host === h || host.endsWith(`.${h}`)) ? 'video' : 'link';
  }
  return (material.fileExt && KINDS[material.fileExt.toLowerCase()]) || 'file';
}

/** The site of a link, without "www.", for display. */
export function linkHost(material: Pick<Material, 'url'>): string | null {
  return hostOf(material.url);
}

/**
 * Turns what a staff member typed into a full https address, or null when it is not one.
 * "www.youtube.com/watch?v=…" becomes "https://www.youtube.com/watch?v=…"; http:// and any other
 * scheme are refused, as they are by the database.
 */
export function normaliseLink(input: string): string | null {
  const value = input.trim();
  if (!value || /\s/.test(value)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' || !url.hostname.includes('.')) return null;
    const result = url.toString();
    return result.length <= 2000 ? result : null;
  } catch {
    return null;
  }
}

/** The materials participants see: published ones only, in the order staff arranged them. */
export function publishedMaterials(session: Session): Material[] {
  return session.materials.filter((m) => m.published);
}

/** Every published material of every session, the latest sessions first. */
export function allMaterials(sessions: Session[]): Material[] {
  return [...sessions]
    .sort((a, b) => b.number - a.number)
    .flatMap((session) => publishedMaterials(session).sort((a, b) => b.sortOrder - a.sortOrder));
}
