import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBodyScrollLock } from '.';

function mockViewportGap(innerWidth: number, clientWidth: number): () => void {
  const prevInner = Object.getOwnPropertyDescriptor(globalThis, 'innerWidth');
  const prevClient = Object.getOwnPropertyDescriptor(document.documentElement, 'clientWidth');

  Object.defineProperty(globalThis, 'innerWidth', {
    configurable: true,
    value: innerWidth,
  });
  Object.defineProperty(document.documentElement, 'clientWidth', {
    configurable: true,
    value: clientWidth,
  });

  return () => {
    if (prevInner) Object.defineProperty(globalThis, 'innerWidth', prevInner);
    if (prevClient) Object.defineProperty(document.documentElement, 'clientWidth', prevClient);
    else delete (document.documentElement as Partial<{ clientWidth: number }>).clientWidth;
  };
}

describe(useBodyScrollLock, () => {
  afterEach(() => {
    document.documentElement.style.scrollbarGutter = '';
    document.documentElement.style.overflowY = '';
    document.body.style.scrollbarGutter = '';
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    document.body.style.marginRight = '';
    document.body.style.touchAction = '';
    vi.restoreAllMocks();
  });

  it('locks body overflow', () => {
    const release = useBodyScrollLock();
    expect(document.body.style.overflow).toBe('hidden');
    release();
  });

  it('restores original overflow after release', () => {
    document.body.style.overflow = 'auto';
    const release = useBodyScrollLock();
    expect(document.body.style.overflow).toBe('hidden');
    release();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('reference-counts concurrent holders', () => {
    const r1 = useBodyScrollLock();
    const r2 = useBodyScrollLock();
    expect(document.body.style.overflow).toBe('hidden');

    r1();
    expect(document.body.style.overflow).toBe('hidden');

    r2();
    expect(document.body.style.overflow).toBe('');
  });

  it('release is idempotent', () => {
    const release = useBodyScrollLock();
    release();
    release();
    expect(document.body.style.overflow).toBe('');
  });

  it('compensates scrollbar width when scrollbar-gutter is auto', () => {
    const restoreGap = mockViewportGap(1440, 1425);
    document.body.style.paddingRight = '4px';

    const release = useBodyScrollLock();
    expect(document.body.style.paddingRight).toBe('19px');

    release();
    expect(document.body.style.paddingRight).toBe('4px');
    restoreGap();
  });

  it('skips padding compensation when html has scrollbar-gutter: stable', () => {
    const restoreGap = mockViewportGap(1440, 1429);
    document.documentElement.style.scrollbarGutter = 'stable';

    const release = useBodyScrollLock();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('');

    release();
    restoreGap();
  });

  it('skips padding compensation when html has scrollbar-gutter: stable both-edges via stylesheet', () => {
    const restoreGap = mockViewportGap(1440, 1429);
    const origGetComputedStyle = globalThis.getComputedStyle;
    vi.spyOn(globalThis, 'getComputedStyle').mockImplementation((el, pseudo) => {
      const style = origGetComputedStyle(el, pseudo);
      if (el === document.documentElement) {
        return new Proxy(style, {
          get(target, prop, receiver) {
            if (prop === 'scrollbarGutter') return 'stable both-edges';
            const value = Reflect.get(target, prop, receiver);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      }
      return style;
    });

    const release = useBodyScrollLock();
    expect(document.body.style.paddingRight).toBe('');

    release();
    restoreGap();
  });

  it('skips padding compensation when body has scrollbar-gutter: stable', () => {
    const restoreGap = mockViewportGap(1440, 1429);
    document.body.style.scrollbarGutter = 'stable';

    const release = useBodyScrollLock();
    expect(document.body.style.paddingRight).toBe('');

    release();
    restoreGap();
  });

  it('skips padding compensation when html forces overflow-y: scroll', () => {
    const restoreGap = mockViewportGap(1440, 1425);
    document.documentElement.style.overflowY = 'scroll';

    const release = useBodyScrollLock();
    expect(document.body.style.paddingRight).toBe('');

    release();
    restoreGap();
  });

  it('disables compensation when options is false and supports custom padding/margin options', () => {
    const restoreGap = mockViewportGap(1440, 1425);

    const r1 = useBodyScrollLock(false);
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('');
    r1();

    const r2 = useBodyScrollLock({ padding: 20, margin: '1rem' });
    expect(document.body.style.paddingRight).toBe('20px');
    expect(document.body.style.marginRight).toBe('1rem');
    r2();

    expect(document.body.style.paddingRight).toBe('');
    expect(document.body.style.marginRight).toBe('');
    restoreGap();
  });
});
