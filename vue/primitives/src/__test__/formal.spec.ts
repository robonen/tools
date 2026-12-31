import {
  ariaIdRefLaw,
  disclosureConsistencyLaw,
  expectZeroListenerLeak,
  extractDomAriaGraph,
  extractDomItems,
  focusContainmentLaw,
  rovingTabstopLaw,
  selectionCardinalityLaw,
  verifyMachine,
} from '@robonen/vue-verify';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { mountFixture, settle, unmountAll } from '../../test/kit/mount';
import FormalFixture from './FormalFixture.vue';

afterEach(unmountAll);

describe(`Formal DOM Invariant Verification [${__RENDERER__}]`, () => {
  it('Tabs: roving tabstop, single-required selection & live ARIA IDREF integrity under randomized clicks/keys', async () => {
    const report = await verifyMachine({
      name: `TabsDOM[${__RENDERER__}]`,
      async setup() {
        const mounted = await mountFixture(FormalFixture, { widget: 'tabs' });
        await settle();
        return mounted;
      },
      teardown: m => m.unmount(),
      invariants: [
        rovingTabstopLaw({
          items: m => extractDomItems(m.el, '[role="tab"]'),
        }),
        selectionCardinalityLaw({
          mode: 'single-required',
          items: m => extractDomItems(m.el, '[role="tab"]', { selectedAttr: 'aria-selected' }),
        }),
        ariaIdRefLaw({
          liveIds: m => extractDomAriaGraph(m.el).liveIds,
          refs: m => extractDomAriaGraph(m.el).refs,
        }),
      ],
      transitions: [
        {
          name: 'clickRandomTab',
          async run(m, ctx) {
            const tabs = [...m.el.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled]):not([data-disabled])')];
            const target = ctx.rng.pick(tabs);
            ctx.note(target.textContent?.trim() ?? target.id);
            await userEvent.click(target);
            await settle();
          },
        },
        {
          name: 'arrowNavigate',
          async run(m, ctx) {
            const activeTab = m.el.querySelector<HTMLElement>('[role="tab"][tabindex="0"]');
            if (!activeTab)
              return;
            activeTab.focus();
            const key = ctx.rng.pick(['{ArrowRight}', '{ArrowLeft}', '{Home}', '{End}'] as const);
            ctx.note(key);
            await userEvent.keyboard(key);
            await settle();
          },
        },
      ],
    }, { seeds: 2, steps: 12 });

    expect(report.totalSteps).toBe(24);
  });

  it('RadioGroup: roving tabstop & single selection cardinality under clicks and arrows', async () => {
    const report = await verifyMachine({
      name: `RadioGroupDOM[${__RENDERER__}]`,
      async setup() {
        const mounted = await mountFixture(FormalFixture, { widget: 'radio' });
        await settle();
        return mounted;
      },
      teardown: m => m.unmount(),
      invariants: [
        rovingTabstopLaw({
          items: m => extractDomItems(m.el, '[role="radio"]'),
        }),
        selectionCardinalityLaw({
          mode: 'single',
          items: m => extractDomItems(m.el, '[role="radio"]', { selectedAttr: 'aria-checked' }),
        }),
      ],
      transitions: [
        {
          name: 'clickRadio',
          async run(m, ctx) {
            const radios = [...m.el.querySelectorAll<HTMLElement>('[role="radio"]:not([disabled]):not([data-disabled])')];
            const target = ctx.rng.pick(radios);
            ctx.note(target.textContent?.trim() ?? 'radio');
            await userEvent.click(target);
            await settle();
          },
        },
        {
          name: 'arrowRadio',
          async run(m, ctx) {
            const current = m.el.querySelector<HTMLElement>('[role="radio"][tabindex="0"]');
            if (!current)
              return;
            current.focus();
            const key = ctx.rng.pick(['{ArrowDown}', '{ArrowUp}'] as const);
            ctx.note(key);
            await userEvent.keyboard(key);
            await settle();
          },
        },
      ],
    }, { seeds: 2, steps: 10 });

    expect(report.totalSteps).toBe(20);
  });

  it('Accordion: disclosure consistency & ARIA IDREF integrity across open/close sequences', async () => {
    const report = await verifyMachine({
      name: `AccordionDOM[${__RENDERER__}]`,
      async setup() {
        const mounted = await mountFixture(FormalFixture, { widget: 'accordion' });
        await settle();
        return mounted;
      },
      teardown: m => m.unmount(),
      invariants: [
        ariaIdRefLaw({
          liveIds: m => extractDomAriaGraph(m.el).liveIds,
          refs: m => extractDomAriaGraph(m.el).refs,
        }),
        {
          name: 'every-trigger-disclosure-coherent',
          check(m) {
            const triggers = [...m.el.querySelectorAll<HTMLElement>('button[aria-expanded]')];
            for (const trigger of triggers) {
              const open = trigger.getAttribute('aria-expanded') === 'true';
              const controls = trigger.getAttribute('aria-controls');
              const content = controls ? m.el.querySelector<HTMLElement>(`#${CSS.escape(controls)}`) : null;
              const law = disclosureConsistencyLaw<null>({
                open: () => open,
                trigger: () => trigger,
                content: () => content,
              });
              const res = law.check(null);
              if (res !== true)
                return res;
            }
            return true;
          },
        },
      ],
      transitions: [
        {
          name: 'clickHeader',
          async run(m, ctx) {
            const triggers = [...m.el.querySelectorAll<HTMLElement>('button[aria-expanded]:not([disabled])')];
            const target = ctx.rng.pick(triggers);
            ctx.note(target.textContent?.trim() ?? target.id);
            await userEvent.click(target);
            await settle();
          },
        },
      ],
    }, { seeds: 2, steps: 10 });

    expect(report.totalSteps).toBe(20);
  });

  it('Calendar: roving tabstop remains strictly 1 across day clicks & month paging', async () => {
    const report = await verifyMachine({
      name: `CalendarDOM[${__RENDERER__}]`,
      async setup() {
        const mounted = await mountFixture(FormalFixture, { widget: 'calendar' });
        await settle();
        return mounted;
      },
      teardown: m => m.unmount(),
      invariants: [
        rovingTabstopLaw({
          items: m => extractDomItems(
            m.el,
            '[data-primitives-calendar-cell-trigger]:not([data-outside-view])',
          ),
        }),
      ],
      transitions: [
        {
          name: 'clickDay',
          async run(m, ctx) {
            const days = [...m.el.querySelectorAll<HTMLElement>(
              '[data-primitives-calendar-cell-trigger]:not([data-outside-view]):not([data-disabled]):not([aria-disabled="true"])',
            )];
            if (days.length === 0)
              return;
            const d = ctx.rng.pick(days);
            ctx.note(d.getAttribute('data-value') ?? '');
            await userEvent.click(d);
            await settle();
          },
        },
        {
          name: 'pageMonth',
          async run(m, ctx) {
            const buttons = [...m.el.querySelectorAll<HTMLButtonElement>('button[aria-label*="month" i]:not([disabled])')];
            if (buttons.length === 0)
              return;
            const btn = ctx.rng.pick(buttons);
            ctx.note(btn.getAttribute('aria-label') ?? 'page');
            await userEvent.click(btn);
            await settle();
          },
        },
      ],
    }, { seeds: 2, steps: 10 });

    expect(report.totalSteps).toBe(20);
  });

  it('Tree: roving tabstop & visible treeitem ARIA bounds under clicks and keyboard arrows', async () => {
    const report = await verifyMachine({
      name: `TreeDOM[${__RENDERER__}]`,
      async setup() {
        const mounted = await mountFixture(FormalFixture, { widget: 'tree' });
        await settle();
        return mounted;
      },
      teardown: m => m.unmount(),
      invariants: [
        rovingTabstopLaw({
          items: m => extractDomItems(m.el, '[role="treeitem"]'),
        }),
      ],
      transitions: [
        {
          name: 'clickTreeItem',
          async run(m, ctx) {
            const items = [...m.el.querySelectorAll<HTMLElement>('[role="treeitem"]:not([aria-disabled="true"])')];
            const item = ctx.rng.pick(items);
            ctx.note(item.textContent?.trim().slice(0, 16) ?? 'item');
            await userEvent.click(item);
            await settle();
          },
        },
        {
          name: 'arrowTree',
          async run(m, ctx) {
            const focused = m.el.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]');
            if (!focused)
              return;
            focused.focus();
            const key = ctx.rng.pick(['{ArrowDown}', '{ArrowUp}', '{ArrowRight}', '{ArrowLeft}'] as const);
            ctx.note(key);
            await userEvent.keyboard(key);
            await settle();
          },
        },
      ],
    }, { seeds: 2, steps: 10 });

    expect(report.totalSteps).toBe(20);
  });

  it('Dialog: disclosure consistency, portal ARIA IDREF integrity, focus containment & zero listener leak', async () => {
    await expectZeroListenerLeak(async () => {
      const report = await verifyMachine({
        name: `DialogDOM[${__RENDERER__}]`,
        async setup() {
          const mounted = await mountFixture(FormalFixture, { widget: 'dialog' });
          await settle();
          return mounted;
        },
        teardown: m => m.unmount(),
        invariants: [
          disclosureConsistencyLaw({
            open: () => Boolean(document.querySelector('[role="dialog"]')),
            trigger: m => m.el.querySelector('[aria-haspopup="dialog"]'),
            content: () => document.querySelector('[role="dialog"]'),
          }),
          focusContainmentLaw({
            when: () => Boolean(document.querySelector('[role="dialog"]')),
            container: () => document.querySelector('[role="dialog"]'),
          }),
          ariaIdRefLaw({
            liveIds: m => extractDomAriaGraph(m.el, {
              portalRoots: [document.body],
              skipClosedAriaControls: true,
            }).liveIds,
            refs: m => extractDomAriaGraph(m.el, {
              portalRoots: [document.body],
              skipClosedAriaControls: true,
            }).refs,
          }),
        ],
        transitions: [
          {
            name: 'openViaTrigger',
            guard: () => !document.querySelector('[role="dialog"]'),
            async run(m) {
              const trigger = m.el.querySelector<HTMLElement>('[aria-haspopup="dialog"]')!;
              await userEvent.click(trigger);
              await settle();
            },
          },
          {
            name: 'closeViaEscape',
            guard: () => Boolean(document.querySelector('[role="dialog"]')),
            async run() {
              await userEvent.keyboard('{Escape}');
              await settle();
            },
          },
        ],
      }, { seeds: 1, steps: 6 });

      expect(report.totalSteps).toBe(6);
    }, `DialogDOM[${__RENDERER__}] global listeners`);
  });

  it('Popover: portaled disclosure consistency, cross-portal ARIA IDREF integrity & zero listener leak', async () => {
    await expectZeroListenerLeak(async () => {
      const report = await verifyMachine({
        name: `PopoverDOM[${__RENDERER__}]`,
        async setup() {
          const mounted = await mountFixture(FormalFixture, { widget: 'popover' });
          await settle();
          return mounted;
        },
        teardown: m => m.unmount(),
        invariants: [
          disclosureConsistencyLaw({
            open: () => Boolean(document.querySelector('[role="dialog"][aria-label="Inspector settings"]')),
            trigger: m => m.el.querySelector('button[aria-expanded]'),
            content: () => document.querySelector('[role="dialog"][aria-label="Inspector settings"]'),
          }),
          ariaIdRefLaw({
            liveIds: m => extractDomAriaGraph(m.el, {
              portalRoots: [document.body],
              skipClosedAriaControls: true,
            }).liveIds,
            refs: m => extractDomAriaGraph(m.el, {
              portalRoots: [document.body],
              skipClosedAriaControls: true,
            }).refs,
          }),
        ],
        transitions: [
          {
            name: 'clickTrigger',
            guard: () => !document.querySelector('[role="dialog"][aria-label="Inspector settings"]'),
            async run(m) {
              const trigger = m.el.querySelector<HTMLElement>('button[aria-expanded]')!;
              await userEvent.click(trigger);
              await settle();
            },
          },
          {
            name: 'closePopover',
            guard: () => Boolean(document.querySelector('[role="dialog"][aria-label="Inspector settings"]')),
            async run(_m, ctx) {
              if (ctx.rng.bool()) {
                await userEvent.keyboard('{Escape}');
              }
              else {
                const closeBtn = document.querySelector<HTMLElement>('[role="dialog"][aria-label="Inspector settings"] button')!;
                await userEvent.click(closeBtn);
              }
              await settle();
            },
          },
        ],
      }, { seeds: 2, steps: 6 });

      expect(report.totalSteps).toBe(12);
    }, `PopoverDOM[${__RENDERER__}] global listeners`);
  });

  it('Virtualized Carousel (1,000 slides): bounded DOM node budget & slide ARIA invariants', async () => {
    const report = await verifyMachine({
      name: `CarouselVirtualDOM[${__RENDERER__}]`,
      async setup() {
        const mounted = await mountFixture(FormalFixture, { widget: 'carousel' });
        await settle();
        return mounted;
      },
      teardown: m => m.unmount(),
      invariants: [
        {
          name: 'bounded-virtual-dom-window-and-slide-aria',
          check(m) {
            const slides = [...m.el.querySelectorAll<HTMLElement>('[data-carousel-slide]')];
            if (slides.length === 0)
              return 'virtualized carousel rendered 0 slides';
            // Out of 1,000 total slides, DOM must never mount more than a small overscan window!
            if (slides.length > 20)
              return `virtualization leak: rendered ${slides.length} DOM slides out of 1,000`;
            for (const sl of slides) {
              if (sl.getAttribute('role') !== 'group' || sl.getAttribute('aria-roledescription') !== 'slide')
                return 'virtual slide missing role="group" or aria-roledescription="slide"';
            }
            return true;
          },
        },
      ],
      transitions: [
        {
          name: 'clickNext',
          guard: m => !m.el.querySelector<HTMLButtonElement>('button[aria-label="Next slide"]')?.disabled,
          async run(m) {
            await userEvent.click(m.el.querySelector<HTMLElement>('button[aria-label="Next slide"]')!);
            await settle();
          },
        },
        {
          name: 'clickPrev',
          guard: m => !m.el.querySelector<HTMLButtonElement>('button[aria-label="Previous slide"]')?.disabled,
          async run(m) {
            await userEvent.click(m.el.querySelector<HTMLElement>('button[aria-label="Previous slide"]')!);
            await settle();
          },
        },
      ],
    }, { seeds: 2, steps: 8 });

    expect(report.totalSteps).toBe(16);
  });
});
