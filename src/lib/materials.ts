import type { Material, Session } from '../data/types';

export type MaterialKind = 'presentation' | 'document' | 'video' | 'file';

const KINDS: Record<string, MaterialKind> = {
  ppt: 'presentation', pptx: 'presentation', key: 'presentation',
  pdf: 'document', doc: 'document', docx: 'document', txt: 'document',
  mp4: 'video', mov: 'video', webm: 'video', m4v: 'video',
};

/** The kind of a learning material, taken from its file extension. */
export function materialKind(fileExt: string | null): MaterialKind {
  return (fileExt && KINDS[fileExt.toLowerCase()]) || 'file';
}

/** Every material of every session, the latest sessions first. */
export function allMaterials(sessions: Session[]): Material[] {
  return [...sessions]
    .sort((a, b) => b.number - a.number)
    .flatMap((session) => [...session.materials].sort((a, b) => b.sortOrder - a.sortOrder));
}
