import { describe, expect, it } from 'vitest';
import { escapeRegExp } from '.';

const SPECIAL = '\\^$.*+?()[]{}|';

function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('escapeRegExp', () => {
  it('escape every syntax character', () => {
    expect(escapeRegExp(SPECIAL)).toBe('\\\\\\^\\$\\.\\*\\+\\?\\(\\)\\[\\]\\{\\}\\|');
    expect(escapeRegExp('1.5 * (2 + 3)')).toBe('1\\.5 \\* \\(2 \\+ 3\\)');
  });

  it('leave other characters, - and / included', () => {
    expect(escapeRegExp('a-b/c d_é')).toBe('a-b/c d_é');
  });

  it('return the same string when there is nothing to escape', () => {
    const text = 'nothing special here';

    expect(escapeRegExp(text)).toBe(text);
    expect(escapeRegExp('')).toBe('');
  });

  it('match the replace-based copies it replaces', () => {
    for (const text of [SPECIAL, 'a.b', '$1,000.00', '(x)', 'plain', '[a-z]+']) {
      expect(escapeRegExp(text)).toBe(text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      expect(escapeRegExp(text)).toBe(text.replaceAll(/[$()*+.?[\\\]^{|}]/g, '\\$&'));
    }
  });

  it('build patterns that match the text literally, in every flag mode', () => {
    const next = random(5);
    const alphabet = `${SPECIAL}ab -/é😀\n`;

    for (let i = 0; i < 2000; i++) {
      let text = '';

      for (let j = Math.floor(next() * 12); j > 0; j--)
        text += [...alphabet][Math.floor(next() * [...alphabet].length)];

      for (const flags of ['', 'u', 'v']) {
        const pattern = new RegExp(`^${escapeRegExp(text)}$`, flags);

        expect(pattern.test(text), `${text} /${flags}`).toBe(true);
        expect(pattern.test(`${text}x`)).toBe(false);
      }
    }
  });

  it('escape a character class member', () => {
    expect(new RegExp(`^[${escapeRegExp(']^\\')}]+$`).test(']^\\')).toBe(true);
  });
});
