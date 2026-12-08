import type { Component } from 'vue';
import { describe, it } from 'vitest';
import { nextTick } from 'vue';
import { mountFixtureNow, renderer } from './mount';

export interface BenchOptions {
  /** A fixture that renders `n` instances (prop `n`). */
  fixture: Component;
  /** Changes every instance once (for example flips a shared model). */
  update: (el: HTMLElement) => unknown;
  /** Instance counts. @default [1, 100, 1000] */
  scales?: number[];
}

/**
 * Group 6: mount, update and unmount benchmarks at several scales, in the
 * renderer of the running config: `vitest bench --run`, or with
 * `-c vitest.vapor.config.ts`. Uses the Vitest 5 `bench` fixture.
 */
export function benchComponent(name: string, options: BenchOptions): void {
  describe(`${name} [${renderer}]`, () => {
    for (const n of options.scales ?? [1, 100, 1000]) {
      it(`×${n}`, async ({ bench }) => {
        let mounted: ReturnType<typeof mountFixtureNow> | undefined;

        // `compare` prints both side by side in the bench report.
        await bench.compare(
          bench(`mount + unmount ×${n}`, async () => {
            mountFixtureNow(options.fixture, { n }).unmount();
          }),
          bench(`update ×${n}`, {
            beforeAll: async () => {
              mounted = mountFixtureNow(options.fixture, { n });
            },
            afterAll: () => mounted?.unmount(),
          }, async () => {
            await options.update(mounted!.el);
            await nextTick();
          }),
        );
      });
    }
  });
}
