import { describe, expect, it } from 'vitest';
import { computed, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { getSideAndAlignFromPlacement } from '../composables/placement';
import { usePopper } from '../composables/usePopper';
import { usePopperAnchor } from '../composables/usePopperAnchor';
import { usePopperArrow } from '../composables/usePopperArrow';
import { usePopperContent } from '../composables/usePopperContent';

const virtual = { getBoundingClientRect: () => ({ x: 0, y: 0, width: 10, height: 10, top: 0, left: 0, right: 10, bottom: 10, toJSON: () => ({}) }) as DOMRect };

describe('usePopper (logic)', () => {
  it('splits a placement into side and alignment', () => {
    expect(getSideAndAlignFromPlacement('top')).toEqual(['top', 'center']);
    expect(getSideAndAlignFromPlacement('left-end')).toEqual(['left', 'end']);
  });

  it('keeps the content off screen and unanimated until it is placed', () => {
    const { result, stop } = runComposable(() => {
      const popper = usePopper();
      return usePopperContent({ popper, side: 'right', align: 'start' });
    });
    expect(result.isPositioned.value).toBe(false);
    expect(result.parts.wrapper.value).toMatchObject({ 'data-popper-content-wrapper': '', style: { transform: 'translate(0, -200%)', minWidth: 'max-content' } });
    expect(result.parts.content.value).toMatchObject({ 'data-side': 'right', 'data-align': 'start', style: { animation: 'none' } });
    stop();
  });

  it('anchors to a virtual reference and lets it go', () => {
    const reference = shallowRef<typeof virtual | undefined>(virtual);
    const { result, stop } = runComposable(() => {
      const popper = usePopper();
      usePopperAnchor({ popper, reference });
      return popper;
    });
    expect(result.anchor.value).toBe(virtual);
    stop();
    expect(result.anchor.value).toBeUndefined();
  });

  it('turns and sizes the arrow by the side the content is on', () => {
    const placedSide = shallowRef<'top' | 'bottom' | 'left' | 'right'>('top');
    const { result, stop } = runComposable(() => usePopperArrow({
      content: { placedSide: computed(() => placedSide.value), arrowX: computed(() => 12), arrowY: computed(() => 0), shouldHideArrow: computed(() => true), setArrow: () => {} },
      width: 20,
      rounded: true,
    }));
    expect(result.parts.wrapper.value.style).toMatchObject({ position: 'absolute', left: '12px', bottom: 0, transform: 'translateY(100%)', visibility: 'hidden' });
    expect(result.parts.svg.value).toMatchObject({ width: 20, height: 5, viewBox: '0 0 12 6', preserveAspectRatio: 'none' });
    expect(result.parts.arrow.value).not.toHaveProperty('viewBox');
    expect(result.path.value).toContain('C');
    placedSide.value = 'left';
    expect(result.parts.wrapper.value.style).toMatchObject({ right: 0, transform: 'translateY(50%) rotate(-90deg) translateX(50%)' });
    stop();
  });
});
