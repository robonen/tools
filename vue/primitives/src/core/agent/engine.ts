import type { App, EffectScope } from 'vue';
import type { AgentRegistration } from './registry';
import type {
  Agent,
  AgentActResult,
  AgentAction,
  AgentAllow,
  AgentCallOptions,
  AgentChange,
  AgentComponent,
  AgentDescriptor,
  AgentItem,
  AgentOptions,
  AgentQuery,
  AgentStep,
  ObservedChange,
  ObservedChangeSource,
} from './types';
import { isEqual, unique } from '@robonen/stdlib';
import { effectScope, getCurrentScope, nextTick, onScopeDispose, watch } from 'vue';
import {
  buttonsIn,
  byDocumentOrder,
  confirmOf,
  isHiddenFromAgent,
  isSecret,
  isUnreachable,
  labelOf,
  rowOf,
  sectionsOf,
  setNativeValue,
  textIn,
} from './dom';
import { appProvideAgent, appProvideAgentRegistry, provideAgent, provideAgentRegistry } from './context';
import { createAgentRegistry } from './registry';
import { agentTools } from './tools';

const REDACTED = '[redacted]';
const ITEMS_SHOWN = 10;
const PAGE_SIZE = 50;
const SNAPSHOT_LIMIT = 200;
const OFF_PAGE_LIMIT = 100;
const MODALITY_WINDOW = 1000;
const DEFAULT_TIMEOUT = 300_000;
/** State keys that `expect` can check, in order of preference. */
const PRIMARY_KEYS = ['checked', 'pressed', 'value', 'open'] as const;
/** State keys that represent form/control values in `act().values`. */
const FIELD_KEYS = ['checked', 'pressed', 'value'] as const;

const NATIVE_SELECTOR = 'input:not([type="hidden"]):not([type="file"]), textarea, select, button';

interface Entry {
  ref: string;
  kind: string;
  el: Element;
  descriptor: AgentDescriptor;
  registration?: AgentRegistration;
}

interface Described {
  entry: Entry;
  label?: string;
  row?: string;
  sections: string[];
  key: string;
}

class StepError extends Error {}

const keyOf = (value: unknown): string => (value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value));
const isEmpty = (value: unknown) => value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
const fold = (text: string) => text.toLowerCase().normalize('NFKD').replaceAll(/\p{M}/gu, '').replaceAll(/\s+/g, ' ').trim();
const primaryKey = (state: Record<string, unknown>) => PRIMARY_KEYS.find(key => key in state);

function hasWholeWords(text: string | undefined, words: string[]): boolean {
  if (!text)
    return false;

  const own = new Set(fold(text).split(/[^\p{L}\p{N}]+/u));
  return words.every(word => own.has(word));
}

function readState(descriptor: AgentDescriptor): Record<string, unknown> {
  try {
    return descriptor.state();
  }
  catch {
    return {};
  }
}

// ── Native fields and buttons, described like components ────────────────────

function nativeDescriptor(el: HTMLElement): AgentDescriptor | undefined {
  if (el.getAttribute('aria-hidden') === 'true')
    return undefined;

  const disabled = () => (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true';
  const element = () => el;

  if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
    return {
      kind: el.type,
      element,
      disabled,
      state: () => ({ checked: el.checked }),
      actions: {
        setChecked: (checked: boolean) => {
          if (el.checked !== checked)
            el.click();
        },
      },
    };
  }

  if (el instanceof HTMLButtonElement || (el instanceof HTMLInputElement && ['button', 'submit', 'reset'].includes(el.type))) {
    return { kind: 'button', element, disabled, state: () => ({}), actions: { press: () => el.click() } };
  }

  if (el instanceof HTMLSelectElement) {
    return {
      kind: 'select',
      element,
      disabled,
      state: () => ({ value: el.value }),
      items: () => [...el.options].map(option => ({ value: option.value, label: option.label || option.text, disabled: option.disabled })),
      actions: { setValue: (value: string) => setNativeValue(el, String(value)) },
    };
  }

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return {
      kind: 'textbox',
      element,
      disabled: () => el.disabled || el.readOnly,
      secret: isSecret(el),
      state: () => ({ value: el.value }),
      actions: { setValue: (value: string | number) => setNativeValue(el, String(value)) },
    };
  }

  return undefined;
}

// ── Waiting for the page to settle after a step ─────────────────────────────

async function settle(): Promise<void> {
  await nextTick();
  await new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => resolve());
    else
      setTimeout(resolve, 0);
  });
  // Microtasks queued by the frame (a controlled value rolled back, for example).
  await Promise.resolve();
  await nextTick();
}

function withTimeout<T>(value: T | Promise<T>, ms: number, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new StepError(`No answer from allow within ${ms} ms.`)), ms);
    const abort = () => reject(new StepError('Canceled.'));
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve(value).then(resolve, reject).finally(() => {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    });
  });
}

/**
 * Creates the agent bridge: an `Agent` with the standard `snapshot`, `query`
 * and `act` tools over the components on the page and its native fields.
 * Give it the app's components with `app.use(agent)`; nothing in the bridge
 * runs, and components register nothing, until it is installed. On the server
 * it installs nothing.
 *
 * Components are read and driven through the descriptors their composables
 * register (`useAgentDescriptor`): the same model a click goes through, so
 * `update:*` events, `onBeforeChange` vetoes and controlled values all apply.
 */
export function createAgent(options: AgentOptions = {}): Agent {
  const registry = createAgentRegistry();
  const timeout = options.timeout ?? DEFAULT_TIMEOUT;
  const root = () => options.root?.() ?? globalThis.document;

  let nextRef = 1;
  const refs = new Map<AgentRegistration, string>();
  const nativeRefs = new WeakMap<Element, string>();
  const nativeDescriptors = new WeakMap<Element, AgentDescriptor>();
  const offPage = new Map<string, { key: string; component: AgentComponent }>();
  let destroyed = false;
  let acting = 0;

  // ── Entries ───────────────────────────────────────────────────────────────

  const describe = (entry: Entry): Described => {
    const label = labelOf(entry.el);
    const row = rowOf(entry.el);
    const sections = sectionsOf(entry.el);
    return { entry, label, row, sections, key: `${entry.kind}|${label ?? ''}|${row ?? ''}|${sections.join(' > ')}` };
  };

  const refOfRegistration = (registration: AgentRegistration, el?: Element): string => {
    let ref = refs.get(registration);

    if (ref)
      return ref;

    // A component that comes back, like a field on a tab shown again, keeps its ref.
    if (el) {
      const { key } = describe({ ref: '', kind: registration.descriptor.kind, el, descriptor: registration.descriptor });

      for (const [oldRef, record] of offPage) {
        if (record.key === key) {
          offPage.delete(oldRef);
          ref = oldRef;
          break;
        }
      }
    }

    ref ??= `c${nextRef++}`;
    refs.set(registration, ref);
    return ref;
  };

  const liveEntries = (): Entry[] => {
    const entries: Entry[] = [];
    const owned: Element[] = [];

    for (const registration of registry.registrations) {
      const { descriptor } = registration;
      const el = descriptor.element();

      if (!el?.isConnected || isHiddenFromAgent(el))
        continue;

      entries.push({ ref: refOfRegistration(registration, el), kind: descriptor.kind, el, descriptor, registration });
      owned.push(el, ...(descriptor.owns?.() ?? []));
    }

    const scope = root();

    if (scope) {
      for (const el of scope.querySelectorAll<HTMLElement>(NATIVE_SELECTOR)) {
        if (isHiddenFromAgent(el) || owned.some(container => container.contains(el)))
          continue;

        let descriptor = nativeDescriptors.get(el);

        if (!descriptor) {
          descriptor = nativeDescriptor(el);

          if (!descriptor)
            continue;

          nativeDescriptors.set(el, descriptor);
        }

        let ref = nativeRefs.get(el);

        if (!ref) {
          ref = `c${nextRef++}`;
          nativeRefs.set(el, ref);
        }

        entries.push({ ref, kind: descriptor.kind, el, descriptor });
      }
    }

    return entries.sort((a, b) => byDocumentOrder(a.el, b.el));
  };

  const isDisabled = (entry: Entry, state: Record<string, unknown>) =>
    entry.descriptor.disabled?.() === true || state.disabled === true || isUnreachable(entry.el);

  const secretOf = (entry: Entry) => entry.descriptor.secret === true || isSecret(entry.el);

  const redact = (entry: Entry, key: string, value: unknown) =>
    secretOf(entry) && key !== 'checked' && key !== 'open' && key !== 'disabled' ? (isEmpty(value) ? '' : REDACTED) : value;

  const containersOf = (entry: Entry): Element[] => {
    const deduped = unique([entry.el, ...(entry.descriptor.owns?.() ?? [])]);
    return deduped.filter(el => !deduped.some(other => other !== el && other.contains(el)));
  };

  const ownedButtons = (entry: Entry) => {
    if (entry.kind === 'button')
      return [];

    return buttonsIn(containersOf(entry)).filter(button => button.el !== entry.el);
  };

  const wireItems = (entry: Entry, items: readonly AgentItem[]) =>
    items.map(item => ({ value: keyOf(item.value), label: secretOf(entry) ? REDACTED : item.label }));

  const toComponent = (d: Described, withSection: boolean): AgentComponent => {
    const { entry } = d;
    const state = readState(entry.descriptor);
    const disabled = isDisabled(entry, state);
    const out: AgentComponent = { ref: entry.ref, component: entry.kind, actions: [] };

    if (d.label)
      out.label = d.label;
    if (d.row)
      out.row = d.row;
    if (withSection && d.sections.length > 0)
      out.section = d.sections.join(' > ');

    for (const key in state) {
      if (key !== 'disabled' && state[key] !== undefined)
        out[key] = redact(entry, key, state[key]);
    }

    const items = entry.descriptor.items?.();

    if (items && items.length > 0) {
      if (items.length <= ITEMS_SHOWN)
        out.items = wireItems(entry, items);
      else
        out.more = items.length;
    }

    const buttons = ownedButtons(entry);

    if (buttons.length > 0)
      out.buttons = buttons.map(button => button.name);

    if (entry.el.matches('[role="dialog"], [role="alertdialog"]') || entry.descriptor.owns) {
      const text = containersOf(entry).flatMap(textIn);

      if (text.length > 0)
        out.text = text;
    }

    const confirm = confirmOf(entry.el);

    if (confirm)
      out.confirm = confirm;

    if (disabled)
      out.disabled = true;
    else
      out.actions = unique([...Object.keys(entry.descriptor.actions), ...(buttons.length > 0 ? ['press'] : [])]);

    return out;
  };

  const describeAll = () => {
    const described = liveEntries().map(describe);
    const labels = new Map<string, number>();

    for (const d of described) {
      if (d.label)
        labels.set(fold(d.label), (labels.get(fold(d.label)) ?? 0) + 1);
    }

    const ambiguous = (d: Described) => d.label !== undefined && (labels.get(fold(d.label)) ?? 0) > 1;
    return { described, ambiguous };
  };

  // Components leaving the page are kept with the state they had.
  registry.onChange((registration, added) => {
    if (added || destroyed)
      return;

    const ref = refs.get(registration);
    const el = registration.descriptor.element();

    if (!ref || !el)
      return;

    const entry: Entry = { ref, kind: registration.descriptor.kind, el, descriptor: registration.descriptor, registration };
    const d = describe(entry);
    const component = { ...toComponent(d, true), offPage: true, actions: [] };
    delete component.buttons;
    offPage.set(ref, { key: d.key, component });
    refs.delete(registration);

    if (offPage.size > OFF_PAGE_LIMIT)
      offPage.delete(offPage.keys().next().value!);
  });

  // ── Resolving a step's ref ────────────────────────────────────────────────

  const resolve = (text: string, described: Described[]): Described => {
    const wanted = text.trim();
    const byRef = described.find(d => d.entry.ref === wanted);

    if (byRef)
      return byRef;

    if (offPage.has(wanted))
      throw new StepError(`"${wanted}" is not on the page now.`);

    const parts = wanted.split(/\s*>\s*/).map(fold).filter(Boolean);
    const name = parts.pop() ?? '';
    const exactPath = (d: Described) => parts.every(part => d.sections.some(section => fold(section) === part));
    const wordPath = (d: Described) => parts.every(part => d.sections.some(section => fold(section) === part || hasWholeWords(section, part.split(' '))));
    const pathChecks = parts.length > 0 ? [exactPath, wordPath] : [exactPath];
    const tiers: Array<(d: Described) => boolean> = [
      d => d.label !== undefined && fold(d.label) === name,
      d => d.row !== undefined && fold(d.row) === name,
      d => fold(d.entry.kind) === name,
      d => hasWholeWords(d.label, name.split(' ')) || hasWholeWords(d.row, name.split(' ')),
    ];

    for (const inPath of pathChecks) {
      for (const tier of tiers) {
        const found = described.filter(d => tier(d) && inPath(d));

        if (found.length === 1)
          return found[0]!;

        if (found.length > 1) {
          const list = found.slice(0, 10).map(d => `${d.entry.ref} ${d.label ?? d.entry.kind}${d.sections.length > 0 ? ` (in ${d.sections.join(' > ')})` : ''}${d.row ? ` [${d.row}]` : ''}`);
          throw new StepError(`"${wanted}" matches ${found.length} components: ${list.join('; ')}. Use a ref, or put the section first, like "Section > Label".`);
        }
      }
    }

    const gone = [...offPage.values()].find(record => record.component.label !== undefined && fold(record.component.label) === name);

    if (gone)
      throw new StepError(`"${wanted}" is not on the page now (it was ${gone.component.ref}).`);

    const known = described.slice(0, 25).map(d => `${d.entry.ref} ${d.label ?? d.entry.kind}`);
    throw new StepError(`Nothing named "${wanted}". On the page: ${known.join('; ') || 'nothing'}.`);
  };

  // ── Observing changes ─────────────────────────────────────────────────────

  const listeners = new Set<(change: ObservedChange) => void>();
  let observer: { scope: EffectScope; stop: () => void } | undefined;
  let modality: { source: ObservedChangeSource; at: number } | undefined;

  const sourceNow = (): ObservedChangeSource => {
    if (acting > 0)
      return 'agent';

    return modality && performance.now() - modality.at < MODALITY_WINDOW ? modality.source : 'programmatic';
  };

  const emit = (entry: Entry, key: string, value: unknown, previous: unknown) => {
    const change: ObservedChange = {
      ref: entry.ref,
      component: entry.kind,
      label: labelOf(entry.el),
      row: rowOf(entry.el),
      key,
      value: redact(entry, key, value),
      previous: redact(entry, key, previous),
      source: sourceNow(),
    };

    for (const listener of listeners)
      listener(change);
  };

  const diffAndEmit = (entry: Entry, now: Record<string, unknown>, before: Record<string, unknown> | undefined) => {
    for (const key of new Set([...Object.keys(now), ...Object.keys(before ?? {})])) {
      if (!isEqual(now[key], before?.[key]))
        emit(entry, key, now[key], before?.[key]);
    }
  };

  const startObserving = () => {
    const doc = root();
    const scope = effectScope(true);
    const watchers = new Map<AgentRegistration, () => void>();

    const watchRegistration = (registration: AgentRegistration) => {
      scope.run(() => {
        const stop = watch(() => readState(registration.descriptor), (now, before) => {
          const el = registration.descriptor.element();

          if (el)
            diffAndEmit({ ref: refOfRegistration(registration, el), kind: registration.descriptor.kind, el, descriptor: registration.descriptor, registration }, now, before);
        }, { flush: 'sync' });
        watchers.set(registration, stop);
      });
    };

    registry.registrations.forEach(watchRegistration);
    const offChange = registry.onChange((registration, added) => {
      if (added) {
        watchRegistration(registration);
      }
      else {
        watchers.get(registration)?.();
        watchers.delete(registration);
      }
    });

    // Native fields: compared with the value they had when last seen.
    const lastNative = new WeakMap<Element, Record<string, unknown>>();
    const onNative = (event: Event) => {
      const el = event.target as HTMLElement | null;

      if (!el?.matches?.(NATIVE_SELECTOR))
        return;

      const entry = liveEntries().find(e => e.el === el && !e.registration);

      if (!entry)
        return;

      const now = readState(entry.descriptor);
      diffAndEmit(entry, now, lastNative.get(el));
      lastNative.set(el, now);
    };

    const onPointer = (event: PointerEvent) => {
      modality = { source: (['mouse', 'touch', 'pen'].includes(event.pointerType) ? event.pointerType : 'mouse') as ObservedChangeSource, at: performance.now() };
    };
    const onKey = () => {
      modality = { source: 'keyboard', at: performance.now() };
    };

    for (const el of doc?.querySelectorAll<HTMLElement>(NATIVE_SELECTOR) ?? [])
      lastNative.set(el, nativeDescriptor(el)?.state() ?? {});

    doc?.addEventListener('input', onNative, true);
    doc?.addEventListener('change', onNative, true);
    doc?.addEventListener('pointerdown', onPointer as EventListener, true);
    doc?.addEventListener('keydown', onKey, true);

    observer = {
      scope,
      stop: () => {
        offChange();
        scope.stop();
        doc?.removeEventListener('input', onNative, true);
        doc?.removeEventListener('change', onNative, true);
        doc?.removeEventListener('pointerdown', onPointer as EventListener, true);
        doc?.removeEventListener('keydown', onKey, true);
      },
    };
  };

  // ── The tools ─────────────────────────────────────────────────────────────

  const snapshot = (): AgentComponent[] => {
    const { described, ambiguous } = describeAll();
    const components = described.slice(0, SNAPSHOT_LIMIT).map(d => toComponent(d, ambiguous(d)));

    if (described.length > SNAPSHOT_LIMIT)
      components.push({ ref: 'more', component: 'more', more: described.length - SNAPSHOT_LIMIT, actions: [] });

    return [...components, ...[...offPage.values()].map(record => record.component)];
  };

  const query = async (input: AgentQuery): Promise<AgentComponent[] | { error: string }> => {
    if (typeof input !== 'object' || input === null)
      return { error: 'query takes an object, like { "text": "Email" }.' };

    const { described, ambiguous } = describeAll();

    if (input.within !== undefined) {
      let d: Described;

      try {
        d = resolve(String(input.within), described);
      }
      catch (error) {
        return { error: (error as Error).message };
      }

      const items = d.entry.descriptor.items?.() ?? [];
      const from = Math.max(0, Math.trunc(input.from ?? 0));
      const component = toComponent(d, true);
      component.items = wireItems(d.entry, items.slice(from, from + PAGE_SIZE));
      component.more = Math.max(0, items.length - from - PAGE_SIZE);
      return [component];
    }

    const words = input.text ? fold(String(input.text)).split(' ').filter(Boolean) : [];
    const kind = input.kind ? fold(String(input.kind)) : undefined;
    const out: AgentComponent[] = [];

    for (const d of described) {
      if (kind && fold(d.entry.kind) !== kind)
        continue;

      const component = toComponent(d, input.closed === true || ambiguous(d));

      if (words.length > 0) {
        const matchesSelf = hasWholeWords(d.label, words) || hasWholeWords(d.row, words);
        const items = d.entry.descriptor.items?.() ?? [];
        const matchingItems = items.filter(item => hasWholeWords(item.label, words));

        if (!matchesSelf && matchingItems.length === 0)
          continue;

        if (!matchesSelf) {
          component.items = wireItems(d.entry, matchingItems);
          delete component.more;
        }
      }

      out.push(component);
    }

    if (input.closed) {
      for (const record of offPage.values()) {
        if ((!kind || fold(record.component.component) === kind) && (words.length === 0 || hasWholeWords(record.component.label, words)))
          out.push(record.component);
      }
    }

    return out;
  };

  const act = async (input: { steps: AgentStep[] }, call: AgentCallOptions = {}): Promise<AgentActResult> => {
    const steps: AgentActResult['steps'] = [];
    const fieldValues = () => {
      const values: Record<string, unknown> = {};

      for (const d of describeAll().described) {
        const state = readState(d.entry.descriptor);
        const key = FIELD_KEYS.find(k => k in state);

        if (key && d.entry.kind !== 'button')
          values[d.label ?? d.entry.ref] = redact(d.entry, key, state[key]);
      }

      return values;
    };
    const openComponents = (): AgentComponent[] => {
      const { described, ambiguous } = describeAll();
      return described
        .filter(d => d.entry.kind !== 'collapsible' && readState(d.entry.descriptor).open === true)
        .map(d => toComponent(d, ambiguous(d)));
    };
    const fail = (step: number, message: string): AgentActResult => ({
      ok: false,
      error: { step, message },
      steps,
      appeared: [],
      open: openComponents(),
      values: fieldValues(),
    });

    if (destroyed)
      return fail(0, 'The agent bridge was destroyed.');

    if (typeof input !== 'object' || input === null || !Array.isArray(input.steps))
      return fail(0, 'act takes { "steps": [{ "ref": "…", "action": "…", "args": […] }] }.');

    const signal = call.signal ?? new AbortController().signal;
    const allows = [options.allow, call.allow].filter((allow): allow is AgentAllow => typeof allow === 'function');
    const before = new Set(liveEntries().map(entry => entry.ref));

    for (const [index, step] of input.steps.entries()) {
      if (typeof step?.ref !== 'string' || typeof step.action !== 'string' || (step.args !== undefined && !Array.isArray(step.args)))
        return fail(index, 'A step is { "ref": string, "action": string, "args"?: array }.');

      try {
        const states = new Map<string, { entry: Entry; label?: string; state: Record<string, unknown> }>();
        const seedStates = () => {
          for (const e of liveEntries()) {
            if (!states.has(e.ref))
              states.set(e.ref, { entry: e, label: labelOf(e.el), state: readState(e.descriptor) });
          }
        };
        seedStates();

        const runAsAgent = async (fn: () => unknown) => {
          acting++;
          try {
            await fn();
            await settle();
          }
          finally {
            acting--;
          }
          seedStates();
        };

        // Resolve the step's target; if it sits inside an unmounted tab or
        // collapsed section named in the path (or remembered in `offPage`),
        // open those containers outermost-first so the target mounts.
        let d: Described;
        try {
          d = resolve(step.ref, describeAll().described);
        }
        catch (initialError) {
          if (step.action === 'expect')
            throw initialError;

          const rawParts = step.ref.trim().split(/\s*>\s*/).map(fold).filter(Boolean);
          const leaf = rawParts.at(-1) ?? '';
          const offRecord = offPage.get(step.ref.trim())
            ?? [...offPage.values()].find(r => r.component.label !== undefined && fold(r.component.label) === leaf);
          const offSegments = offRecord?.component.section
            ? offRecord.component.section.split(/\s*>\s*/).map(fold).filter(Boolean)
            : [];
          const segments = unique([...offSegments, ...rawParts.slice(0, -1)]);

          let openedAny = false;
          for (let pass = 0; pass < 6 && segments.length > 0; pass++) {
            let progressed = false;
            const { described } = describeAll();

            for (const seg of segments) {
              // 1. Inactive tab or menubar item matching `seg`
              const switcher = described.find((cand) => {
                if (cand.entry.kind !== 'tabs' && cand.entry.kind !== 'menubar')
                  return false;
                const st = readState(cand.entry.descriptor);
                if (isDisabled(cand.entry, st) || typeof cand.entry.descriptor.actions.setValue !== 'function')
                  return false;
                const items = cand.entry.descriptor.items?.() ?? [];
                return items.some(it => !it.disabled && (fold(it.label) === seg || fold(String(it.value)) === seg) && !isEqual(st.value, it.value));
              });

              if (switcher) {
                const items = switcher.entry.descriptor.items?.() ?? [];
                const targetItem = items.find(it => !it.disabled && (fold(it.label) === seg || fold(String(it.value)) === seg))!;
                await runAsAgent(() => (switcher.entry.descriptor.actions.setValue as (v: unknown) => unknown)(targetItem.value));
                openedAny = true;
                progressed = true;
                break;
              }

              // 2. Closed collapsible / accordion item matching `seg`
              const section = described.find((cand) => {
                if (cand.entry.kind !== 'collapsible')
                  return false;
                const st = readState(cand.entry.descriptor);
                return st.open === false
                  && !isDisabled(cand.entry, st)
                  && typeof cand.entry.descriptor.actions.setOpen === 'function'
                  && cand.label !== undefined
                  && fold(cand.label) === seg;
              });

              if (section) {
                await runAsAgent(() => (section.entry.descriptor.actions.setOpen as (v: boolean) => unknown)(true));
                openedAny = true;
                progressed = true;
                break;
              }

              // 3. Closed native `<details>` whose `<summary>` matches `seg`
              const scope = root();
              if (scope) {
                const details = [...scope.querySelectorAll<HTMLDetailsElement>('details:not([open])')]
                  .find((el) => {
                    const summary = el.querySelector(':scope > summary');
                    return summary ? fold(summary.textContent ?? '') === seg : false;
                  });
                if (details) {
                  await runAsAgent(() => {
                    details.open = true;
                  });
                  openedAny = true;
                  progressed = true;
                  break;
                }
              }
            }

            if (!progressed)
              break;

            try {
              d = resolve(step.ref, describeAll().described);
              break;
            }
            catch {
              // Keep expanding inner segments on the next pass.
            }
          }

          if (!openedAny)
            throw initialError;

          d ??= resolve(step.ref, describeAll().described);
        }

        // If the target is already mounted in the DOM (`unmountOnHide: false`,
        // `forceMount`, or `<details>`) inside collapsed ancestors, open them
        // outermost-first before acting on the target.
        if (step.action !== 'expect') {
          const ancestors: Element[] = [];
          for (let cur = d.entry.el.parentElement; cur; cur = cur.parentElement) {
            if (
              (cur instanceof HTMLDetailsElement && !cur.open)
              || cur.hasAttribute('hidden')
              || (cur.getAttribute('role') === 'tabpanel' && cur.getAttribute('data-state') === 'inactive')
              || (cur.getAttribute('role') === 'region' && cur.getAttribute('data-state') === 'closed')
            ) {
              ancestors.unshift(cur);
            }
          }

          let expandedAncestor = false;
          for (const anc of ancestors) {
            if (anc instanceof HTMLDetailsElement) {
              if (!anc.open && !anc.querySelector(':scope > summary')?.contains(d.entry.el)) {
                await runAsAgent(() => {
                  anc.open = true;
                });
                expandedAncestor = true;
              }
              continue;
            }

            const labelledBy = anc.getAttribute('aria-labelledby');
            const panelId = anc.id;
            const currentLive = liveEntries();

            if (anc.getAttribute('role') === 'tabpanel') {
              const scope = root();
              const triggerEl = labelledBy && scope ? scope.querySelector(`[id="${CSS.escape(labelledBy)}"]`) : null;
              const triggerName = triggerEl ? labelOf(triggerEl) : undefined;
              const tabsEntry = currentLive.find(e =>
                e.kind === 'tabs'
                && ((triggerEl && e.el.contains(triggerEl)) || (panelId && e.el.querySelector(`[aria-controls="${CSS.escape(panelId)}"]`))));
              if (tabsEntry && typeof tabsEntry.descriptor.actions.setValue === 'function') {
                const items = tabsEntry.descriptor.items?.() ?? [];
                const match = triggerName
                  ? items.find(it => !it.disabled && fold(it.label) === fold(triggerName))
                  : undefined;
                if (match) {
                  await runAsAgent(() => (tabsEntry.descriptor.actions.setValue as (v: unknown) => unknown)(match.value));
                  expandedAncestor = true;
                }
              }
              continue;
            }

            const collapsibleEntry = currentLive.find(e =>
              e.kind === 'collapsible'
              && ((labelledBy && e.el.id === labelledBy) || (panelId && e.el.getAttribute('aria-controls') === panelId)));
            if (collapsibleEntry && readState(collapsibleEntry.descriptor).open === false && typeof collapsibleEntry.descriptor.actions.setOpen === 'function') {
              await runAsAgent(() => (collapsibleEntry.descriptor.actions.setOpen as (v: boolean) => unknown)(true));
              expandedAncestor = true;
            }
          }

          if (expandedAncestor)
            d = resolve(d.entry.ref, describeAll().described);
        }

        const { entry } = d;
        const name = `${d.label ?? entry.kind} (${entry.ref})`;
        const args = step.args ?? [];
        let stateBefore = readState(entry.descriptor);

        if (step.action === 'expect') {
          if (args.length === 0)
            throw new StepError(`expect on ${name} needs what to check, as "args": [value].`);

          const key = primaryKey(stateBefore);
          const wanted = args[0];
          const items = entry.descriptor.items?.() ?? [];
          const shown = key ? stateBefore[key] : undefined;
          const shownLabel = items.find(item => isEqual(item.value, shown))?.label;
          const ok = (key !== undefined && (isEqual(shown, wanted) || (typeof wanted === 'string' && shownLabel !== undefined && fold(shownLabel) === fold(wanted))))
            || (typeof wanted === 'string' && d.row !== undefined && hasWholeWords(d.row, fold(wanted).split(' ')));

          if (!ok)
            throw new StepError(`${name} is ${JSON.stringify(redact(entry, key ?? 'value', shown))}, not ${JSON.stringify(wanted)}.`);

          steps.push({ step: index, ref: entry.ref });
          continue;
        }

        if (isDisabled(entry, stateBefore))
          throw new StepError(`${name} is disabled.`);

        // Auto-open a closed menu or popup before selecting an item or pressing
        // a button inside its portalled content.
        let autoOpenedSelf = false;
        const closeAutoOpened = async () => {
          if (autoOpenedSelf && typeof entry.descriptor.actions.setOpen === 'function')
            await runAsAgent(() => (entry.descriptor.actions.setOpen as (v: boolean) => unknown)(false));
        };

        const ownAction = entry.descriptor.actions[step.action] as ((...a: unknown[]) => unknown) | undefined;
        const needsOpenPopup = stateBefore.open === false
          && typeof entry.descriptor.actions.setOpen === 'function'
          && (
            step.action === 'select'
            || (step.action === 'press' && args.length > 0 && !ownAction && ownedButtons(entry).every(b => fold(b.name) !== fold(String(args[0])) && !hasWholeWords(b.name, fold(String(args[0])).split(' '))))
          );

        if (needsOpenPopup) {
          await runAsAgent(() => (entry.descriptor.actions.setOpen as (v: boolean) => unknown)(true));
          autoOpenedSelf = true;
          stateBefore = readState(entry.descriptor);
        }

        // What the step does, and which element's marks apply to it.
        let run: () => unknown;
        let marked: Element = entry.el;
        let expected: { key: string; value: unknown } | undefined;

        if (step.action === 'press' && args.length > 0 && !ownAction) {
          const wanted = fold(String(args[0]));
          const buttons = ownedButtons(entry);
          const button = buttons.find(b => fold(b.name) === wanted) ?? buttons.find(b => hasWholeWords(b.name, wanted.split(' ')));

          if (!button) {
            await closeAutoOpened();
            throw new StepError(`No button "${String(args[0])}" in ${name}. Its buttons: ${buttons.map(b => b.name).join(', ') || 'none'}.`);
          }

          marked = button.el;
          run = () => button.el.click();
        }
        else if (ownAction) {
          let callArgs = args;

          if (step.action === 'setValue' && args.length > 0) {
            // An item's label stands for its value.
            const items = entry.descriptor.items?.() ?? [];
            const byValue = items.find(item => isEqual(item.value, args[0]) || keyOf(item.value) === String(args[0]));
            const byLabel = typeof args[0] === 'string' ? items.find(item => fold(item.label) === fold(args[0] as string)) : undefined;
            const item = byValue ?? byLabel;

            if (items.length > 0 && !item)
              throw new StepError(`${name} has no item "${String(args[0])}". Its items: ${items.slice(0, 20).map(i => i.label).join(', ')}${items.length > 20 ? ', …' : ''}.`);

            callArgs = [item ? item.value : args[0], ...args.slice(1)];
            expected = { key: 'value', value: item ? item.value : args[0] };
          }
          else if (step.action === 'select' && args.length > 0) {
            const items = entry.descriptor.items?.() ?? [];
            const wantedText = String(args[0]);
            const byValue = items.find(item => isEqual(item.value, args[0]) || keyOf(item.value) === wantedText);
            const byLabel = typeof args[0] === 'string'
              ? (items.find(item => fold(item.label) === fold(wantedText)) ?? items.find(item => hasWholeWords(item.label, fold(wantedText).split(' '))))
              : undefined;
            const item = byValue ?? byLabel;

            if (items.length > 0 && !item) {
              await closeAutoOpened();
              throw new StepError(`${name} has no item "${wantedText}". Its items: ${items.slice(0, 20).map(i => i.label).join(', ')}${items.length > 20 ? ', …' : ''}.`);
            }

            if (item?.disabled) {
              await closeAutoOpened();
              throw new StepError(`"${item.label}" in ${name} is disabled.`);
            }

            if (item) {
              const buttons = ownedButtons(entry);
              const btn = buttons.find(b => fold(b.name) === fold(item.label));
              if (btn)
                marked = btn.el;
              callArgs = [item.label, ...args.slice(1)];
            }
          }
          else if (step.action === 'setChecked') {
            if (typeof args[0] !== 'boolean')
              throw new StepError(`setChecked on ${name} takes true or false, as "args": [true].`);

            expected = { key: 'checked', value: args[0] };
          }

          run = () => ownAction(...callArgs);
        }
        else {
          const actions = toComponent(d, false).actions;
          await closeAutoOpened();
          throw new StepError(`${name} can't ${step.action}. It takes: ${[...actions, 'expect'].join(', ')}.`);
        }

        const confirm = confirmOf(marked) ?? confirmOf(entry.el);
        const action: AgentAction = { ref: entry.ref, component: entry.kind, label: d.label, action: step.action, args, confirm };

        if (confirm && allows.length === 0) {
          await closeAutoOpened();
          throw new StepError(`Needs a person: "${confirm}". Ask them to do it themselves.`);
        }

        for (const allow of allows) {
          if (!(await withTimeout(allow(action, { signal }), timeout, signal))) {
            await closeAutoOpened();
            throw new StepError(confirm ? `Needs a person: "${confirm}". They didn't approve it.` : `${name}: the step was refused.`);
          }
        }

        await runAsAgent(run);

        if (expected && expected.key in stateBefore) {
          const now = readState(entry.descriptor)[expected.key];

          if (!isEqual(now, expected.value))
            throw new StepError(`${name} didn't change: it is still ${JSON.stringify(redact(entry, expected.key, now))}.`);
        }

        const changes: AgentChange[] = [];

        for (const [, was] of states) {
          const now = readState(was.entry.descriptor);

          for (const key of new Set([...Object.keys(now), ...Object.keys(was.state)])) {
            if (!isEqual(now[key], was.state[key]))
              changes.push({ component: was.entry.kind, label: was.label, key, value: redact(was.entry, key, now[key]) });
          }
        }

        steps.push({ step: index, ref: entry.ref, ...(changes.length > 0 ? { changes } : {}) });
      }
      catch (error) {
        return fail(index, error instanceof StepError ? error.message : `Step failed: ${(error as Error)?.message ?? String(error)}`);
      }
    }

    const { described, ambiguous } = describeAll();
    const appeared = described
      .filter(d => !before.has(d.entry.ref) && !isUnreachable(d.entry.el))
      .map(d => toComponent(d, ambiguous(d)));
    return { ok: true, steps, appeared, open: openComponents(), values: fieldValues() };
  };

  const agent: Agent = {
    snapshot: () => snapshot(),
    query,
    act,
    subscribe(listener) {
      listeners.add(listener);

      if (!observer && !destroyed)
        startObserving();

      return () => {
        listeners.delete(listener);

        if (listeners.size === 0 && observer) {
          observer.stop();
          observer = undefined;
        }
      };
    },
    tools: agentTools,
    destroy() {
      destroyed = true;
      listeners.clear();
      observer?.stop();
      observer = undefined;
      offPage.clear();
      refs.clear();
    },
    install(app: App) {
      // On the server there is no page to drive: components register nothing.
      if (globalThis.document === undefined)
        return;

      appProvideAgentRegistry(app)(registry);
      appProvideAgent(app)(agent);

      const unmount = app.unmount.bind(app);
      app.unmount = () => {
        unmount();
        agent.destroy();
      };
    },
    provide() {
      if (globalThis.document === undefined)
        return;

      provideAgentRegistry(registry);
      provideAgent(agent);

      if (getCurrentScope())
        onScopeDispose(() => agent.destroy());
    },
  };

  return agent;
}
