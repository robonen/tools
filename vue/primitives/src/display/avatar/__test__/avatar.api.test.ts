import type { AvatarImageLoadingStatus } from '../index';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import { axeViolations, mountFixture, unmountAll } from '../../../../test/kit';
import { AvatarFallback, AvatarImage, AvatarRoot } from '../index';

const VALID_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

describe('Avatar (VDOM component API)', () => {
  afterEach(unmountAll);

  it('emits @loading-status-change, forwards referrerPolicy/crossOrigin, and supports non-void `as` with a default slot', async () => {
    const events: AvatarImageLoadingStatus[] = [];

    const Host = defineComponent({
      setup() {
        return () =>
          h('div', [
            h(AvatarRoot, { class: 'img-avatar' }, {
              default: () => [
                h(AvatarImage, {
                  src: VALID_PIXEL,
                  alt: 'Grace Hopper',
                  referrerPolicy: 'no-referrer',
                  crossOrigin: 'anonymous',
                  onLoadingStatusChange: (s: AvatarImageLoadingStatus) => events.push(s),
                }),
                h(AvatarFallback, null, { default: () => 'GH' }),
              ],
            }),
            h(AvatarRoot, { class: 'custom-as-avatar' }, {
              default: () => [
                h(
                  AvatarImage,
                  {
                    as: 'span',
                    src: VALID_PIXEL,
                    'aria-label': 'Custom avatar badge',
                  },
                  { default: () => h('svg', { 'aria-hidden': 'true' }) },
                ),
              ],
            }),
          ]);
      },
    });

    const { el } = await mountFixture(Host);
    const deadline = Date.now() + 2000;
    while (!events.includes('loaded') && Date.now() < deadline)
      await new Promise(resolve => setTimeout(resolve, 10));
    await nextTick();

    const img = el.querySelector<HTMLImageElement>('.img-avatar img')!;
    expect(img.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(img.getAttribute('crossorigin')).toBe('anonymous');
    expect(events.at(-1)).toBe('loaded');

    const spanImg = el.querySelector<HTMLElement>('.custom-as-avatar [data-primitives-avatar-image]')!;
    expect(spanImg.tagName).toBe('SPAN');
    expect(spanImg.getAttribute('role')).toBe('img');
    expect(spanImg.querySelector('svg')).not.toBeNull();
    expect(await axeViolations(el)).toEqual([]);
  });
});
