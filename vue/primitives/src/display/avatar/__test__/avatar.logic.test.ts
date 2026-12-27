import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useAvatar } from '../composables/useAvatar';
import { useAvatarFallback, useAvatarImage } from '../composables/useAvatarParts';

describe('useAvatar, useAvatarImage & useAvatarFallback (logic)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('detects cached images synchronously, mirrors referrerPolicy/crossOrigin, rejects 0×0 onload, and cancels stale loads', async () => {
    const created: ManualImg[] = [];
    class ManualImg {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      complete = false;
      naturalWidth = 0;
      referrerPolicy = '';
      crossOrigin: string | null = null;
      private _src = '';
      constructor() {
        created.push(this);
      }

      set src(v: string) {
        this._src = v;
        if (v === '/cached.png') {
          this.complete = true;
          this.naturalWidth = 96;
        }
      }

      get src() {
        return this._src;
      }
    }

    vi.stubGlobal('window', {});
    vi.stubGlobal('Image', ManualImg as unknown as typeof Image);

    const src = shallowRef<string | undefined>('/cached.png');
    const statuses: string[] = [];

    const { result, stop } = runComposable(() => {
      const avatar = useAvatar();
      const image = useAvatarImage({
        avatar,
        src,
        alt: 'Ada',
        referrerPolicy: 'no-referrer',
        crossOrigin: 'anonymous',
        onLoadingStatusChange: s => statuses.push(s),
      });
      const fallback = useAvatarFallback({ avatar });
      return { avatar, image, fallback };
    });

    // Cached image went straight to 'loaded' without flashing 'loading'
    expect(statuses).toEqual(['loaded']);
    expect(result.avatar.status.value).toBe('loaded');
    expect(result.image.visible.value).toBe(true);
    expect(result.fallback.visible.value).toBe(false);
    expect(created[0]!.referrerPolicy).toBe('no-referrer');
    expect(created[0]!.crossOrigin).toBe('anonymous');
    expect(result.image.parts.image.value.style).toBeUndefined();

    // Swap to slow image A, then immediately swap to image B before A resolves
    src.value = '/slow-a.png';
    await nextTick();
    expect(result.avatar.status.value).toBe('loading');
    expect(result.image.parts.image.value.style).toEqual({ display: 'none' });
    expect(result.fallback.visible.value).toBe(true);
    const staleImg = created[1]!;

    src.value = '/good-b.png';
    await nextTick();
    const activeImg = created[2]!;

    // Stale error on A must be ignored
    staleImg.onerror?.();
    expect(result.avatar.status.value).toBe('loading');

    // Degenerate 0×0 onload on B -> 'error'
    activeImg.complete = true;
    activeImg.naturalWidth = 0;
    activeImg.onload?.();
    expect(result.avatar.status.value).toBe('error');
    expect(result.fallback.visible.value).toBe(true);

    // Empty src -> 'error' and no `src` attribute emitted
    src.value = '';
    await nextTick();
    expect(result.avatar.status.value).toBe('error');
    expect((result.image.parts.image.value as Record<string, unknown>)['src']).toBeUndefined();

    stop();
  });

  it('delays fallback visibility by delayMs and resets when status returns to loaded', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', {});

    const { result, stop } = runComposable(() => {
      const avatar = useAvatar({ initialStatus: 'loading' });
      const fallback = useAvatarFallback({ avatar, delayMs: 300 });
      return { avatar, fallback };
    });

    expect(result.fallback.visible.value).toBe(false);
    vi.advanceTimersByTime(299);
    expect(result.fallback.visible.value).toBe(false);
    vi.advanceTimersByTime(1);
    expect(result.fallback.visible.value).toBe(true);

    // Self-corrects back to hidden when image loads, and re-arms delay on next load
    result.avatar.setStatus('loaded');
    await nextTick();
    expect(result.fallback.visible.value).toBe(false);

    result.avatar.setStatus('loading');
    await nextTick();
    expect(result.fallback.visible.value).toBe(false);
    vi.advanceTimersByTime(300);
    expect(result.fallback.visible.value).toBe(true);

    stop();
  });
});
