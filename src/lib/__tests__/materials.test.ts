import { describe, expect, it } from 'vitest';
import type { Material, Session } from '../../data/types';
import { allMaterials, linkHost, materialKind, normaliseLink, publishedMaterials } from '../materials';

const file = (fileExt: string | null) => ({ source: 'file' as const, fileExt, url: null });
const link = (url: string) => ({ source: 'link' as const, fileExt: null, url });

describe('learning material types', () => {
  it('names a file by its extension', () => {
    expect(materialKind(file('pptx'))).toBe('presentation');
    expect(materialKind(file('PDF'))).toBe('document');
    expect(materialKind(file('mp4'))).toBe('video');
    expect(materialKind(file('zip'))).toBe('file');
    expect(materialKind(file(null))).toBe('file');
  });

  it('shows YouTube and Vimeo links as videos and other links as links', () => {
    expect(materialKind(link('https://www.youtube.com/watch?v=abc'))).toBe('video');
    expect(materialKind(link('https://youtu.be/abc'))).toBe('video');
    expect(materialKind(link('https://m.youtube.com/watch?v=abc'))).toBe('video');
    expect(materialKind(link('https://vimeo.com/123'))).toBe('video');
    expect(materialKind(link('https://player.vimeo.com/video/123'))).toBe('video');
    expect(materialKind(link('https://notyoutube.com/x'))).toBe('link');
    expect(materialKind(link('https://www.hbr.org/article'))).toBe('link');
  });

  it('names the site of a link without www', () => {
    expect(linkHost({ url: 'https://www.youtube.com/watch?v=abc' })).toBe('youtube.com');
    expect(linkHost({ url: null })).toBeNull();
  });
});

describe('links typed by staff', () => {
  it('accepts full https addresses and completes a missing scheme', () => {
    expect(normaliseLink(' https://vimeo.com/123 ')).toBe('https://vimeo.com/123');
    expect(normaliseLink('www.youtube.com/watch?v=abc')).toBe('https://www.youtube.com/watch?v=abc');
  });

  it('refuses anything that is not a safe https address', () => {
    expect(normaliseLink('')).toBeNull();
    expect(normaliseLink('http://example.com')).toBeNull();
    expect(normaliseLink('javascript:alert(1)')).toBeNull();
    expect(normaliseLink('data:text/html,hi')).toBeNull();
    expect(normaliseLink('https://exa mple.com')).toBeNull();
    expect(normaliseLink('not a link')).toBeNull();
    expect(normaliseLink('localhost')).toBeNull();
  });
});

describe('what participants see', () => {
  const material = (id: string, sessionNumber: number, published: boolean, sortOrder: number): Material => ({
    id, sessionNumber, title: id, source: 'file', storagePath: `${id}.pdf`, fileExt: 'pdf', url: null, published, sortOrder,
  });
  const session = (number: number, materials: Material[]): Session => ({
    number, title: null, date: null, location: null, gateNumber: null, description: null, status: 'scheduled', speakers: [], materials,
  });

  it('leaves drafts out', () => {
    const s = session(1, [material('a', 1, true, 0), material('b', 1, false, 1)]);
    expect(publishedMaterials(s).map((m) => m.id)).toEqual(['a']);
  });

  it('lists the latest sessions first and the newest material first', () => {
    const sessions = [
      session(1, [material('a', 1, true, 0), material('b', 1, true, 5)]),
      session(2, [material('c', 2, true, 0), material('d', 2, false, 9)]),
    ];
    expect(allMaterials(sessions).map((m) => m.id)).toEqual(['c', 'b', 'a']);
  });
});
