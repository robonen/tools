import { describe, expect, it } from 'vitest';
import { createDefaultRegistry } from '../preset';
import { getSlashItems, getTurnIntoItems, listBlockItems } from '../view/ui/slash-items';

describe('slash & block menu items', () => {
  const registry = createDefaultRegistry();

  it('lists one entry per variant instead of the bare type and filters by title/keyword', () => {
    const items = getSlashItems(registry);
    const types = items.map(item => item.type);
    expect(types).toContain('heading');
    expect(types).toContain('image');
    expect(items.length).toBeGreaterThan(5);

    const headings = listBlockItems(registry).filter(item => item.type === 'heading');
    expect(headings.map(item => item.title)).toEqual(['Heading 1', 'Heading 2', 'Heading 3']);
    expect(headings[1]!.attrs).toEqual({ level: 2 });

    expect(getSlashItems(registry, 'quote').some(item => item.type === 'blockquote')).toBe(true);
    expect(getSlashItems(registry, 'h2').map(item => item.title)).toEqual(['Heading 2']);
    expect(getSlashItems(registry, 'zzzz')).toEqual([]);
  });

  it('turn-into offers text blocks only', () => {
    const items = getTurnIntoItems(registry);
    expect(items.some(item => item.type === 'image' || item.type === 'divider')).toBe(false);
    expect(items.some(item => item.type === 'paragraph')).toBe(true);
  });
});
