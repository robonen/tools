import { mount } from '@vue/test-utils';
import type { VueWrapper } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';

// Smoke test: every `demo.vue` across all primitive categories must MOUNT
// without throwing or emitting Vue warnings (catches stale imports after L1–L3
// migrations, context-consumed-outside-its-Root, null-ref calls at setup, and
// other runtime breakage that type-checking alone does not surface).
const demoModules = import.meta.glob<{ default: unknown }>('../*/*/demo.vue', { eager: true });

const demos = Object.fromEntries(
  Object.entries(demoModules)
    .map(([path, mod]) => {
      const match = path.match(/^\.\.\/([^/]+\/[^/]+)\/demo\.vue$/);
      return [match ? match[1]! : path, mod.default] as const;
    })
    .sort(([a], [b]) => a.localeCompare(b)),
);

const wrappers: Array<VueWrapper<any>> = [];
afterEach(() => {
  while (wrappers.length) wrappers.pop()!.unmount();
  document.body.innerHTML = '';
});

describe('all primitive demos mount without error or Vue warnings', () => {
  it('discovers all primitive demos', () => {
    expect(Object.keys(demos).length).toBeGreaterThanOrEqual(83);
  });

  for (const [name, Comp] of Object.entries(demos)) {
    it(`${name}/demo.vue mounts cleanly`, async () => {
      // Collect Vue warnings (e.g. slot-prop-out-of-scope, missing context,
      // unknown template refs) instead of letting them slip to console.
      const warnings: string[] = [];
      const wrapper = mount(Comp as any, {
        attachTo: document.body,
        global: { config: { warnHandler: (msg: string) => { warnings.push(msg); } } },
      });
      wrappers.push(wrapper);
      await nextTick();
      expect(wrapper.html().length).toBeGreaterThan(0);
      expect(warnings, `Vue warnings in ${name}/demo.vue:\n${warnings.join('\n')}`).toEqual([]);
    });
  }
});
