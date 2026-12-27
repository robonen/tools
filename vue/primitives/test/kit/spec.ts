import type { Component, Plugin } from 'vue';
import type { Agent } from '../../src/core/agent';
import { afterEach, describe, expect, inject, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createAgent } from '../../src/core/agent';
import { axeViolations } from './a11y';
import { globalListenerBalance } from './leaks';
import { fixtureKey, hydrateFixture, mountFixture, renderer, settle, unmountAll } from './mount';

/** The ways a component can be used; a spec's fixtures render the same UI each way. */
export type Usage = 'composable' | 'component' | 'template';

export interface SpecContext {
  /** The container the fixture rendered into. */
  el: HTMLElement;
  /** The element under test, from `spec.target`. */
  target: HTMLElement;
  usage: Usage;
  renderer: 'vdom' | 'vapor';
  /** Real input through the browser (CDP): `user.click`, `user.keyboard('{Space}')`, `user.tab()`. */
  user: typeof userEvent;
  /** Lets updates and a frame run. */
  settle: () => Promise<void>;
  /** The agent, in the agent group. */
  agent?: Agent;
}

export interface Scenario {
  name: string;
  /** Props for the fixture. */
  props?: Record<string, unknown>;
  /** Limit the scenario to some usages. */
  usages?: Usage[];
  run: (t: SpecContext) => unknown;
}

export interface ComponentSpec {
  /** The component, like `'switch'`. */
  name: string;
  /**
   * The same UI three ways: the composable on native elements, the components,
   * and the components with `as="template"` (scoped-slot form, so it is
   * portable to Vapor). Fixtures are SFCs and take the same props.
   */
  fixtures: { composable: Component; component: Component; template?: Component };
  /** Finds the element under test in a fixture. */
  target: (el: HTMLElement) => HTMLElement;
  /**
   * It reacts to hover: the pointer is parked in a corner of the page before
   * each mount (Chrome hovers whatever a new layout puts under a resting pointer).
   */
  hover?: boolean;
  /** Group 2: behavior, run for every usage in both renderers. */
  render: Scenario[];
  /** Group 3: server rendering (default props) and hydration. */
  ssr?: {
    check?: (html: string, usage: Usage) => void;
    afterHydrate?: (t: SpecContext) => unknown;
  };
  /**
   * Group 4: how the agent bridge sees and drives the component. `null` for a
   * part that is not a control (a label): the agent sees what it names.
   */
  agent: {
    kind: string;
    label: string;
    props?: Record<string, unknown>;
    /** State the snapshot must show first. */
    state: Record<string, unknown>;
    /** Steps run one by one, with the state each must leave. */
    steps: Array<{ action: string; args?: unknown[]; state: Record<string, unknown> }>;
  } | null;
  /** Group 5: axe in every state, and the keyboard interactions of its pattern. */
  a11y: {
    /** What axe checks. @default the fixture's container (a teleported part needs `document.body`) */
    context?: (t: SpecContext) => Element;
    states: Array<{ name: string; props?: Record<string, unknown>; run?: (t: SpecContext) => unknown }>;
    keyboard: Scenario[];
  };
}

/** Types a spec. */
export function defineComponentSpec(spec: ComponentSpec): ComponentSpec {
  return spec;
}

function usagesOf(spec: ComponentSpec, only?: Usage[]): Usage[] {
  return (Object.keys(spec.fixtures) as Usage[]).filter(usage => spec.fixtures[usage] && (!only || only.includes(usage)));
}

/** Moves the pointer to the top left corner of the page, over nothing of a fixture. */
async function parkPointer() {
  const spot = document.createElement('div');
  spot.style.cssText = 'position: fixed; left: 0; top: 0; width: 2px; height: 2px; z-index: 2147483647';
  document.body.append(spot);
  await userEvent.hover(spot);
  spot.remove();
}

async function open(spec: ComponentSpec, usage: Usage, props?: Record<string, unknown>, plugins: Plugin[] = []): Promise<SpecContext> {
  if (spec.hover)
    await parkPointer();

  const { el } = await mountFixture(spec.fixtures[usage]!, props, plugins);
  return { el, target: spec.target(el), usage, renderer, user: userEvent, settle };
}

function captureWarnings() {
  const warn = vi.spyOn(console, 'warn');
  const error = vi.spyOn(console, 'error');

  return {
    messages: () => [...warn.mock.calls, ...error.mock.calls].map(call => call.map(String).join(' ')),
    restore: () => {
      warn.mockRestore();
      error.mockRestore();
    },
  };
}

/**
 * Generates the standard test groups for a component from its spec: render
 * (with a listener-leak check), SSR and hydration, agent bridge and
 * accessibility, for every usage, in the renderer of the running config.
 * Logic (group 1) and performance (group 6) live in `*.logic.test.ts` and
 * `*.bench.ts` with `runComposable` and `benchComponent`.
 */
export function runComponentSpec(spec: ComponentSpec): void {
  describe(`${spec.name} [${renderer}]`, () => {
    afterEach(() => unmountAll());

    describe('render', () => {
      for (const scenario of spec.render) {
        for (const usage of usagesOf(spec, scenario.usages)) {
          it(`${scenario.name} (${usage})`, async () => {
            await scenario.run(await open(spec, usage, scenario.props));
          });
        }
      }

      for (const usage of usagesOf(spec)) {
        it(`leaves no global listeners after unmount (${usage})`, async () => {
          // A first mount installs what a renderer keeps for the page's life,
          // like Vapor's delegated event listeners.
          (await mountFixture(spec.fixtures[usage]!)).unmount();

          const balance = await globalListenerBalance(async () => {
            const mounted = await mountFixture(spec.fixtures[usage]!);
            await userEvent.click(spec.target(mounted.el));
            await settle();
            mounted.unmount();
          });

          expect(balance, 'listeners on window/document/body left after unmount').toBe(0);
        });
      }
    });

    describe('ssr', () => {
      for (const usage of usagesOf(spec)) {
        it(`server-renders and hydrates without mismatches (${usage})`, async () => {
          const fixture = spec.fixtures[usage]!;
          const key = fixtureKey(fixture);
          const output = inject('ssr')[key];

          expect(output, `no server output for ${key}`).toBeDefined();

          if ('error' in output!)
            throw new Error(`Server rendering of ${key} failed: ${output.error}`);

          spec.ssr?.check?.(output!.html, usage);

          if (spec.hover)
            await parkPointer();

          const warnings = captureWarnings();
          const { el } = await hydrateFixture(fixture, output!.html);
          const mismatches = warnings.messages().filter(text => /hydrat|mismatch/i.test(text));
          warnings.restore();

          expect(mismatches).toEqual([]);
          await spec.ssr?.afterHydrate?.({ el, target: spec.target(el), usage, renderer, user: userEvent, settle });
        });
      }
    });

    const agentSpec = spec.agent;

    if (agentSpec) {
      describe('agent', () => {
        for (const usage of usagesOf(spec)) {
          it(`is seen and driven by the agent (${usage})`, async () => {
            const agent = createAgent();
            const t = await open(spec, usage, agentSpec.props, [agent]);
            const find = () => agent.snapshot().find(c => c.component === agentSpec.kind && c.label === agentSpec.label);

            expect(find(), `no ${agentSpec.kind} "${agentSpec.label}" in the snapshot`).toMatchObject(agentSpec.state);

            for (const step of agentSpec.steps) {
              const result = await agent.act({ steps: [{ ref: agentSpec.label, action: step.action, args: step.args }] });
              expect(result.ok, result.error?.message).toBe(true);
              expect(find()).toMatchObject(step.state);
            }

            expect(t.el.isConnected).toBe(true);
          });
        }

        it('registers nothing without an agent', async () => {
          const agent = createAgent();
          await open(spec, 'component');
          expect(agent.snapshot().filter(c => c.component === agentSpec.kind)).toEqual([]);
        });
      });
    }

    describe('a11y', () => {
      for (const state of spec.a11y.states) {
        for (const usage of usagesOf(spec)) {
          it(`has no axe violations: ${state.name} (${usage})`, async () => {
            const t = await open(spec, usage, state.props);
            await state.run?.(t);
            await settle();
            expect(await axeViolations(spec.a11y.context?.(t) ?? t.el)).toEqual([]);
          });
        }
      }

      for (const scenario of spec.a11y.keyboard) {
        for (const usage of usagesOf(spec, scenario.usages)) {
          it(`keyboard: ${scenario.name} (${usage})`, async () => {
            await scenario.run(await open(spec, usage, scenario.props));
          });
        }
      }
    });
  });
}
