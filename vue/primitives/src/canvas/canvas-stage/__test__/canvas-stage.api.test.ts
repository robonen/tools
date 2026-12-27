import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { CanvasStageRoot } from '../index';

const cleanups: Array<() => void> = [];
afterEach(() => {
  while (cleanups.length)
    cleanups.pop()!();
  document.body.innerHTML = '';
});

function raf(n = 2): Promise<void> {
  return new Promise((resolve) => {
    let i = 0;
    const step = () => {
      if (++i >= n)
        resolve();
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

describe('CanvasStageRoot (API)', () => {
  it('auto-measures intrinsic content size when contentWidth/contentHeight are omitted', async () => {
    const exposed = ref<InstanceType<typeof CanvasStageRoot> | null>(null);
    const Harness = defineComponent({
      setup: () => () =>
        h(
          CanvasStageRoot,
          {
            ref: (r: unknown) => {
              exposed.value = r as InstanceType<typeof CanvasStageRoot> | null;
            },
            style: 'position: relative; width: 400px; height: 300px;',
          },
          {
            default: () => h('div', { 'data-child': '', style: 'width: 250px; height: 120px;' }, 'x'),
          },
        ),
    });

    const wrapper = mount(Harness, { attachTo: document.body });
    cleanups.push(() => wrapper.unmount());
    await raf(3);
    await nextTick();

    expect(exposed.value!.contentSize.width).toBeCloseTo(250, 0);
    expect(exposed.value!.contentSize.height).toBeCloseTo(120, 0);
  });
});
