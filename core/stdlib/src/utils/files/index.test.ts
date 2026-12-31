import { describe, expect, it } from 'vitest';
import { matchesAcceptToken, validateFiles } from './index';

describe('file validation utilities', () => {
  const png = { name: 'photo.png', type: 'image/png', size: 1024 };
  const pdf = { name: 'doc.pdf', type: 'application/pdf', size: 5000 };
  const big = { name: 'big.png', type: 'image/png', size: 10_000 };

  it('matches MIME wildcards, exact MIME types, and extensions', () => {
    expect(matchesAcceptToken(png, 'image/*')).toBe(true);
    expect(matchesAcceptToken(png, '.png')).toBe(true);
    expect(matchesAcceptToken(pdf, 'image/*')).toBe(false);
    expect(matchesAcceptToken(pdf, 'application/pdf')).toBe(true);
    expect(matchesAcceptToken(pdf, '*/*')).toBe(true);
  });

  it('splits accepted and rejected files by type, size, and count', () => {
    const res = validateFiles([png, pdf, big, { name: 'second.png', type: 'image/png', size: 512 }], {
      accept: 'image/*',
      maxSize: 4096,
      maxFiles: 1,
    });
    expect(res.accepted).toHaveLength(1);
    expect(res.accepted[0]?.name).toBe('photo.png');
    expect(res.rejected.map(r => r.reason)).toEqual(['type', 'size', 'count']);
  });
});
