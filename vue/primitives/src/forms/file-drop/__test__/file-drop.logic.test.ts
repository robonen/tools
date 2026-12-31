import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useFileDrop, validateDroppedFiles } from '../index';

describe('validateDroppedFiles & useFileDrop (logic)', () => {
  it('filters by accept MIME/extension, maxSize, and maxFiles', () => {
    const img = new File(['abc'], 'photo.png', { type: 'image/png' });
    const big = new File(['x'.repeat(200)], 'huge.png', { type: 'image/png' });
    const exe = new File(['bin'], 'app.exe', { type: 'application/octet-stream' });

    const { accepted, rejected } = validateDroppedFiles([img, big, exe], {
      accept: 'image/*,.pdf',
      maxSize: 100,
      maxFiles: 2,
    });

    expect(accepted).toEqual([img]);
    expect(rejected.map(r => r.reason)).toEqual(['size', 'type']);

    const { result, stop } = runComposable(() => useFileDrop({ accept: '.png' }));
    result.addFiles([img], 'drop');
    expect(result.files.value).toHaveLength(1);
    result.clear();
    expect(result.files.value).toHaveLength(0);
    stop();
  });
});
