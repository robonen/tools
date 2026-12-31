import type { ReactivityProbeApi } from './ReactivityProbe.vue';
import { afterEach, describe, expect, it } from 'vitest';
import { mountFixture, settle, unmountAll } from '../../test/kit/mount';
import ReactivityProbe from './ReactivityProbe.vue';

afterEach(unmountAll);

async function mountProbe() {
  let api!: ReactivityProbeApi;
  const mounted = await mountFixture(ReactivityProbe, {
    onReady: (exposed: ReactivityProbeApi) => {
      api = exposed;
    },
  });
  await settle();
  api.resetCounts();
  return { ...mounted, api };
}

describe(`Reactivity render-trigger gates [${__RENDERER__}]`, () => {
  it('definePart: no-op reactive rebuild skips VDOM render & Vapor setDynamicProps RenderEffect', async () => {
    const { el, api } = await mountProbe();

    api.bumpNoop();
    api.bumpNoop();
    await settle();

    expect(api.getCounts().partBindRuns).toBe(0);
    expect(api.getCounts().partUpdated).toBe(0);
    expect(el.querySelector('[data-probe="part"]')?.getAttribute('data-state')).toBe('off');

    api.toggleActive();
    await settle();

    expect(api.getCounts().partBindRuns).toBe(1);
    expect(el.querySelector('[data-probe="part"]')?.getAttribute('data-state')).toBe('on');
  });

  it('useTabs: switching tab triggers <=2 of 6 tab items (0 triggers on untouched tabs)', async () => {
    const { api } = await mountProbe();

    api.selectTab('t1');
    await settle();

    const { tabTriggers } = api.getCounts();
    const touched = tabTriggers.filter(c => c > 0).length;
    expect(touched).toBeLessThanOrEqual(2);
    expect(tabTriggers.slice(2)).toEqual([0, 0, 0, 0]);
  });

  it('useListbox: selecting option triggers <=2 of 8 option items (0 triggers on untouched options)', async () => {
    const { api } = await mountProbe();

    api.selectOption('o1');
    await settle();

    const { optionTriggers } = api.getCounts();
    const touched = optionTriggers.filter(c => c > 0).length;
    expect(touched).toBeLessThanOrEqual(2);
    expect(optionTriggers.slice(2)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('useDateField: stepping day segment triggers 0 renders on year and month segments', async () => {
    const { el, api } = await mountProbe();

    api.stepDay();
    await settle();

    const { segmentTriggers } = api.getCounts();
    expect(segmentTriggers.year).toBe(0);
    expect(segmentTriggers.month).toBe(0);
    expect(segmentTriggers.day).toBeGreaterThanOrEqual(1);
    expect(el.querySelector('[data-segment="day"]')?.getAttribute('aria-valuenow')).toBe('11');
  });
});
