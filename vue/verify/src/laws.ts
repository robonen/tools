import type { MaybeRefOrGetter, Ref } from 'vue';
import type { Invariant } from './model';
import { shallowEqualArray } from '@robonen/stdlib';
import { effectScope, isRef, ref, toValue } from 'vue';
import { fail } from './errors';
import { expectReactiveChange, expectStableRef } from './reactivity';

export interface RovingItemSnapshot {
  readonly id: string;
  readonly tabIndex: number | string | null | undefined;
  readonly disabled?: boolean;
}

export interface RovingTabstopLawOptions<S> {
  readonly name?: string;
  readonly items: (state: S) => readonly RovingItemSnapshot[];
  /** Optional currently focused / active item id; when enabled, it must own `tabIndex === 0`. */
  readonly activeId?: (state: S) => string | null | undefined;
  /**
   * When `true` (default), if at least one enabled item exists, strictly 1 item
   * must have `tabIndex === 0`. Set `false` for composites that permit 0 tabstops
   * before first interaction.
   */
  readonly exactOne?: boolean;
  /** Allow disabled items to hold `tabIndex === 0` (e.g. roving with `focusableWhenDisabled`). */
  readonly allowDisabledFocus?: boolean;
}

function parseTabIndex(raw: number | string | null | undefined): number | null {
  if (typeof raw === 'number')
    return Number.isNaN(raw) ? null : raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const n = Number(raw);
    return Number.isNaN(n) ? null : n;
  }
  return null;
}

/**
 * Formal WAI-ARIA roving tabindex law:
 * - At most 1 (or strictly 1 when enabled items exist) item has `tabIndex === 0`.
 * - Every other item has `tabIndex === -1`.
 * - Disabled items never hold `tabIndex === 0` unless `allowDisabledFocus` is true.
 * - If `activeId` points to an enabled item, that exact item holds `tabIndex === 0`.
 */
export function rovingTabstopLaw<S>(options: RovingTabstopLawOptions<S>): Invariant<S> {
  const {
    name = 'roving-tabstop',
    items: getItems,
    activeId: getActiveId,
    exactOne = true,
    allowDisabledFocus = false,
  } = options;

  return {
    name,
    check(state) {
      const items = getItems(state);
      if (items.length === 0)
        return true;

      const tabstops: RovingItemSnapshot[] = [];
      let enabledCount = 0;

      for (const item of items) {
        if (!item.disabled)
          enabledCount++;
        const ti = parseTabIndex(item.tabIndex);
        if (ti === 0) {
          if (item.disabled && !allowDisabledFocus)
            return `disabled item "${item.id}" has tabIndex=0`;
          tabstops.push(item);
        }
        else if (ti !== -1 && !(item.disabled && ti === null)) {
          return `item "${item.id}" has invalid roving tabIndex=${String(item.tabIndex)} (expected 0 or -1)`;
        }
      }

      if (tabstops.length > 1)
        return `expected <= 1 roving tabstop, found ${tabstops.length}: [${tabstops.map(t => t.id).join(', ')}]`;

      if (exactOne && enabledCount > 0 && tabstops.length !== 1)
        return `expected exactly 1 roving tabstop among ${enabledCount} enabled items, found 0`;

      if (getActiveId) {
        const active = getActiveId(state);
        if (active !== null && active !== undefined) {
          const activeItem = items.find(i => i.id === active);
          if (activeItem && (!activeItem.disabled || allowDisabledFocus)) {
            if (tabstops.length !== 1 || tabstops[0]!.id !== active)
              return `active item "${active}" does not own tabIndex=0 (owner: ${tabstops[0]?.id ?? 'none'})`;
          }
        }
      }

      return true;
    },
  };
}

export interface SelectionItemSnapshot {
  readonly id: string;
  readonly selected: boolean;
  readonly disabled?: boolean;
}

export interface SelectionCardinalityLawOptions<S> {
  readonly name?: string;
  readonly mode: 'single' | 'single-required' | 'multiple' | ((state: S) => 'single' | 'single-required' | 'multiple');
  readonly items: (state: S) => readonly SelectionItemSnapshot[];
  /** Optional model value to cross-check against item `selected` flags. */
  readonly value?: (state: S) => string | null | undefined | readonly string[] | ReadonlySet<string>;
  /** Allow `value` to contain IDs not present in `items`. Default `false`. */
  readonly allowExternalValue?: boolean;
}

function normalizeSelection(raw: string | null | undefined | readonly string[] | ReadonlySet<string>): string[] {
  if (raw === null || raw === undefined || raw === '')
    return [];
  if (typeof raw === 'string')
    return [raw];
  return [...raw];
}

/**
 * Formal selection cardinality and model-to-view coherence law:
 * - `single`: `|selected| <= 1`.
 * - `single-required`: `|selected| === 1` whenever enabled items exist.
 * - `multiple`: any cardinality, no duplicate IDs.
 * - When `value` is provided, the set of items with `selected === true` strictly
 *   equals the model value (no phantom or desynchronized selection).
 */
export function selectionCardinalityLaw<S>(options: SelectionCardinalityLawOptions<S>): Invariant<S> {
  const {
    name = 'selection-cardinality',
    mode: rawMode,
    items: getItems,
    value: getValue,
    allowExternalValue = false,
  } = options;

  return {
    name,
    check(state) {
      const mode = typeof rawMode === 'function' ? rawMode(state) : rawMode;
      const items = getItems(state);
      const selectedIds = items.filter(i => i.selected).map(i => i.id);
      const enabledCount = items.filter(i => !i.disabled).length;

      if (mode === 'single' && selectedIds.length > 1)
        return `single-selection mode has ${selectedIds.length} selected items: [${selectedIds.join(', ')}]`;

      if (mode === 'single-required' && enabledCount > 0 && selectedIds.length !== 1)
        return `single-required mode expected 1 selected item, found ${selectedIds.length}: [${selectedIds.join(', ')}]`;

      if (getValue) {
        const modelIds = normalizeSelection(getValue(state));
        const modelSet = new Set(modelIds);
        if (modelSet.size !== modelIds.length)
          return `model value contains duplicate IDs: [${modelIds.join(', ')}]`;

        const itemIds = new Set(items.map(i => i.id));
        if (!allowExternalValue) {
          for (const id of modelSet) {
            if (!itemIds.has(id))
              return `model value contains unknown item id "${id}"`;
          }
        }

        const viewSet = new Set(selectedIds);
        for (const id of itemIds) {
          const inModel = modelSet.has(id);
          const inView = viewSet.has(id);
          if (inModel !== inView)
            return `model/view selection mismatch on "${id}": model=${String(inModel)}, view=${String(inView)}`;
        }
      }

      return true;
    },
  };
}

export interface AriaIdRefPair {
  readonly sourceId?: string;
  readonly attr: string;
  readonly targetIds: string | null | undefined;
}

export interface AriaIdRefLawOptions<S> {
  readonly name?: string;
  /** Optional predicate; law is enforced only while `when(state)` is true (e.g. while open). */
  readonly when?: (state: S) => boolean;
  /** All currently live/mounted IDs in the component scope. */
  readonly liveIds: (state: S) => readonly string[];
  /** All ARIA IDREF / IDREFS attributes to verify against `liveIds`. */
  readonly refs: (state: S) => readonly AriaIdRefPair[];
  /** Reject duplicate IDs inside `liveIds`. Default `true`. */
  readonly requireUniqueIds?: boolean;
}

/**
 * Formal ARIA IDREF referential integrity law:
 * - No duplicate IDs exist within the component scope.
 * - Every space-separated ID referenced by `aria-controls`, `aria-labelledby`,
 *   `aria-describedby`, `aria-activedescendant`, or `aria-owns` resolves to a
 *   live element ID when `when(state)` holds.
 */
export function ariaIdRefLaw<S>(options: AriaIdRefLawOptions<S>): Invariant<S> {
  const {
    name = 'aria-idref-integrity',
    when,
    liveIds: getLiveIds,
    refs: getRefs,
    requireUniqueIds = true,
  } = options;

  return {
    name,
    check(state) {
      const live = getLiveIds(state);
      const idSet = new Set<string>();
      for (const id of live) {
        if (!id)
          continue;
        if (requireUniqueIds && idSet.has(id))
          return `duplicate element id "${id}" in scope`;
        idSet.add(id);
      }

      if (when && !when(state))
        return true;

      for (const refPair of getRefs(state)) {
        if (!refPair.targetIds)
          continue;
        const tokens = refPair.targetIds.trim().split(/\s+/).filter(Boolean);
        for (const token of tokens) {
          if (!idSet.has(token)) {
            const src = refPair.sourceId ? ` on "${refPair.sourceId}"` : '';
            return `dangling ${refPair.attr}="${token}"${src} (not found in [${[...idSet].join(', ')}])`;
          }
        }
      }

      return true;
    },
  };
}

export type AttrMap = Readonly<Record<string, unknown>>;

export interface DisclosureConsistencyLawOptions<S> {
  readonly name?: string;
  readonly open: (state: S) => boolean;
  readonly trigger: (state: S) => AttrMap | Element | null | undefined;
  readonly content?: (state: S) => AttrMap | Element | null | undefined;
  /** Whether trigger exposes `aria-expanded` (default `true`). */
  readonly expectAriaExpanded?: boolean;
}

function readAttr(node: AttrMap | Element | null | undefined, key: string): unknown {
  if (!node)
    return undefined;
  if (typeof Element !== 'undefined' && node instanceof Element)
    return node.getAttribute(key) ?? undefined;
  return (node as AttrMap)[key];
}

/**
 * Formal disclosure consistency law (Dialog, Popover, Accordion, Collapsible,
 * Select, Menu, Drawer):
 * - Trigger `aria-expanded` strictly agrees with `open`.
 * - Trigger & content `data-state` (when present) strictly agree with `'open' | 'closed'`.
 * - When both `trigger['aria-controls']` and `content['id']` are present, they match.
 */
export function disclosureConsistencyLaw<S>(options: DisclosureConsistencyLawOptions<S>): Invariant<S> {
  const {
    name = 'disclosure-consistency',
    open: isOpen,
    trigger: getTrigger,
    content: getContent,
    expectAriaExpanded = true,
  } = options;

  return {
    name,
    check(state) {
      const open = isOpen(state);
      const expectedState = open ? 'open' : 'closed';
      const trigger = getTrigger(state);
      if (!trigger)
        return 'disclosure trigger is missing';

      if (expectAriaExpanded) {
        const expanded = readAttr(trigger, 'aria-expanded');
        const boolVal = expanded === true || expanded === 'true'
          ? true
          : expanded === false || expanded === 'false'
            ? false
            : null;
        if (boolVal !== open)
          return `trigger aria-expanded=${String(expanded)} disagrees with open=${String(open)}`;
      }

      const triggerState = readAttr(trigger, 'data-state');
      if (triggerState !== undefined && triggerState !== expectedState)
        return `trigger data-state="${String(triggerState)}" disagrees with "${expectedState}"`;

      if (getContent) {
        const content = getContent(state);
        if (content) {
          const contentState = readAttr(content, 'data-state');
          if (contentState !== undefined && contentState !== expectedState)
            return `content data-state="${String(contentState)}" disagrees with "${expectedState}"`;

          const controls = readAttr(trigger, 'aria-controls');
          const contentId = readAttr(content, 'id');
          if (typeof controls === 'string' && typeof contentId === 'string' && controls && contentId && controls !== contentId)
            return `trigger aria-controls="${controls}" does not match content id="${contentId}"`;
        }
      }

      return true;
    },
  };
}

export interface RangeOrderLawOptions<S> {
  readonly name?: string;
  readonly values: (state: S) => readonly number[];
  readonly min: number | ((state: S) => number);
  readonly max: number | ((state: S) => number);
  /** Enforce non-decreasing monotonic order (`values[i] <= values[i+1]`). Default `true`. */
  readonly monotonic?: boolean;
  /** Minimum separation between adjacent values. */
  readonly minGap?: number | ((state: S) => number);
  /** Optional conservation constraint (e.g. Splitter panels summing to `100`). */
  readonly sumTo?: number | ((state: S) => number);
  /** Optional step grid alignment relative to `min` (or exact `max`). */
  readonly step?: number | ((state: S) => number);
  /** Floating-point tolerance. Default `1e-6`. */
  readonly tolerance?: number;
}

/**
 * Formal numeric range / order / conservation law for Slider, Splitter, Crop,
 * Levels, and RangeCalendar coordinates.
 */
export function rangeOrderLaw<S>(options: RangeOrderLawOptions<S>): Invariant<S> {
  const {
    name = 'range-order',
    values: getValues,
    min: rawMin,
    max: rawMax,
    monotonic = true,
    minGap: rawMinGap,
    sumTo: rawSumTo,
    step: rawStep,
    tolerance = 1e-6,
  } = options;

  return {
    name,
    check(state) {
      const vals = getValues(state);
      const min = typeof rawMin === 'function' ? rawMin(state) : rawMin;
      const max = typeof rawMax === 'function' ? rawMax(state) : rawMax;
      const minGap = typeof rawMinGap === 'function' ? rawMinGap(state) : rawMinGap;
      const step = typeof rawStep === 'function' ? rawStep(state) : rawStep;
      const sumTo = typeof rawSumTo === 'function' ? rawSumTo(state) : rawSumTo;

      let sum = 0;
      for (let i = 0; i < vals.length; i++) {
        const v = vals[i]!;
        if (!Number.isFinite(v))
          return `value[${i}] is non-finite (${String(v)})`;
        if (v < min - tolerance || v > max + tolerance)
          return `value[${i}]=${v} out of bounds [${min}, ${max}]`;
        if (i > 0) {
          const prev = vals[i - 1]!;
          if (monotonic && v + tolerance < prev)
            return `values not monotonic at index ${i}: ${prev} > ${v}`;
          if (minGap !== undefined && v - prev + tolerance < minGap)
            return `gap between value[${i - 1}]=${prev} and value[${i}]=${v} is < minGap=${minGap}`;
        }
        if (step !== undefined && step > 0) {
          const atMax = Math.abs(v - max) <= tolerance;
          const stepsFromMin = (v - min) / step;
          const snapped = Math.abs(stepsFromMin - Math.round(stepsFromMin)) * step <= tolerance;
          if (!atMax && !snapped)
            return `value[${i}]=${v} is off step grid (min=${min}, step=${step})`;
        }
        sum += v;
      }

      if (sumTo !== undefined && vals.length > 0 && Math.abs(sum - sumTo) > tolerance)
        return `sum of [${vals.join(', ')}] = ${sum} violates conservation sumTo=${sumTo} (tol=${tolerance})`;

      return true;
    },
  };
}

/**
 * Relational postcondition factory asserting that an action on a disabled
 * target leaves `read(state)` completely unchanged.
 */
export function disabledImmutabilityPost<S, V>(
  read: (state: S) => V,
  equals: (a: V, b: V) => boolean = Object.is,
  label = 'value',
): {
  snapshot: (state: S) => V;
  post: (state: S, before: V) => boolean | string;
} {
  return {
    snapshot: read,
    post(state, before) {
      const after = read(state);
      return equals(before, after)
        ? true
        : `disabled transition mutated ${label}: ${JSON.stringify(before)} -> ${JSON.stringify(after)}`;
    },
  };
}

/**
 * Extracts roving-tabindex / selection snapshots from a live DOM subtree
 * (works identically for VDOM and Vue 3.6 Vapor renders).
 */
export function extractDomItems(
  root: ParentNode,
  selector: string,
  options: { selectedAttr?: string } = {},
): Array<RovingItemSnapshot & SelectionItemSnapshot> {
  const { selectedAttr = 'aria-selected' } = options;
  const nodes = [...root.querySelectorAll(selector)];
  return nodes.map((el, index) => ({
    id: el.getAttribute('id') || el.getAttribute('data-value') || `#${index}`,
    tabIndex: el.getAttribute('tabindex'),
    disabled: el.hasAttribute('disabled')
      || el.getAttribute('aria-disabled') === 'true'
      || el.hasAttribute('data-disabled'),
    selected: el.getAttribute(selectedAttr) === 'true'
      || el.getAttribute('aria-checked') === 'true'
      || el.getAttribute('data-state') === 'checked'
      || el.getAttribute('data-state') === 'active',
  }));
}

const ARIA_IDREF_ATTRS = [
  'aria-controls',
  'aria-labelledby',
  'aria-describedby',
  'aria-activedescendant',
  'aria-owns',
] as const;

/**
 * Extracts all `[id]` values and all ARIA IDREF attributes from a live DOM
 * subtree for {@link ariaIdRefLaw}.
 */
export function extractDomAriaGraph(root: ParentNode): {
  liveIds: string[];
  refs: AriaIdRefPair[];
} {
  const liveIds: string[] = [];
  const refs: AriaIdRefPair[] = [];
  const elements = [...root.querySelectorAll('*')];
  for (const el of elements) {
    const id = el.getAttribute('id');
    if (id)
      liveIds.push(id);
    for (const attr of ARIA_IDREF_ATTRS) {
      const targetIds = el.getAttribute(attr);
      if (targetIds)
        refs.push({ sourceId: id ?? el.tagName.toLowerCase(), attr, targetIds });
    }
  }
  return { liveIds, refs };
}

export interface ObserverContractOptions<TResult extends { isSupported: { value: boolean }; stop: () => void }> {
  readonly name: string;
  /** Create the composable with a reactive target ref and a spy callback. */
  readonly create: (target: Ref<HTMLElement | null>, onEntry: () => void) => TResult;
  /** Return total active observer connections currently attached to targets. */
  readonly activeCount: () => number;
  /** Simulate an observer notification on the currently observed target. */
  readonly emit: () => void;
  /** Factory for dummy target elements. Default creates a `<div>`. */
  readonly makeTarget?: () => HTMLElement;
}

/**
 * Formal lifecycle contract verifier for DOM observer composables
 * (`useResizeObserver`, `useIntersectionObserver`, `useMutationObserver`, etc.):
 * 1. Exposes `isSupported.value === true` when API exists.
 * 2. Attaches cleanly to an initial target and invokes callback on emit.
 * 3. Swapping target disconnects the previous target and connects the new one (no leak).
 * 4. Setting target to `null` disconnects cleanly (`activeCount() === 0`).
 * 5. Calling `stop()` disconnects and ignores further target changes.
 * 6. Disposing the owning `effectScope` disconnects automatically (`activeCount() === 0`).
 */
export function verifyObserverContract<TResult extends { isSupported: { value: boolean }; stop: () => void }>(
  options: ObserverContractOptions<TResult>,
): void {
  const { name, create, activeCount, emit, makeTarget = () => document.createElement('div') } = options;

  // Part 1: mount, emit, swap, null, stop
  const scope1 = effectScope();
  try {
    const target = ref<HTMLElement | null>(makeTarget());
    let calls = 0;
    const api = scope1.run(() => create(target, () => {
      calls++;
    }))!;

    if (!api.isSupported.value)
      fail('OBSERVER_SUPPORT', `[${name}] Expected isSupported.value === true`);
    if (activeCount() !== 1)
      fail('OBSERVER_ATTACH', `[${name}] Expected 1 active observer after mount, got ${activeCount()}`);

    emit();
    if (calls < 1)
      fail('OBSERVER_EMIT', `[${name}] Expected callback to fire on emit, got ${calls} calls`);

    target.value = makeTarget();
    if (activeCount() !== 1)
      fail('OBSERVER_SWAP_LEAK', `[${name}] Expected 1 active observer after target swap, got ${activeCount()}`);

    target.value = null;
    if (activeCount() !== 0)
      fail('OBSERVER_NULL_LEAK', `[${name}] Expected 0 active observers after null target, got ${activeCount()}`);

    target.value = makeTarget();
    if (activeCount() !== 1)
      fail('OBSERVER_REATTACH', `[${name}] Expected 1 active observer after re-attach, got ${activeCount()}`);

    api.stop();
    if (activeCount() !== 0)
      fail('OBSERVER_STOP_LEAK', `[${name}] Expected 0 active observers after stop(), got ${activeCount()}`);

    target.value = makeTarget();
    if (activeCount() !== 0)
      fail('OBSERVER_AFTER_STOP', `[${name}] Observer re-attached after stop() (active=${activeCount()})`);
  }
  finally {
    scope1.stop();
  }

  // Part 2: scope disposal auto-cleanup
  const scope2 = effectScope();
  const target2 = ref<HTMLElement | null>(makeTarget());
  scope2.run(() => create(target2, () => {}));
  if (activeCount() !== 1)
    fail('OBSERVER_SCOPE_ATTACH', `[${name}] Expected 1 active observer inside fresh scope, got ${activeCount()}`);
  scope2.stop();
  if (activeCount() !== 0)
    fail('OBSERVER_SCOPE_LEAK', `[${name}] Expected 0 active observers after effectScope.stop(), got ${activeCount()}`);
}

export interface DerivedArrayContractOptions<TIn, TOut> {
  readonly name: string;
  readonly initial: readonly TIn[];
  readonly create: (source: Ref<TIn[]>) => MaybeRefOrGetter<readonly TOut[]>;
  readonly reference: (input: readonly TIn[]) => readonly TOut[];
  /** A mutation whose derived output MUST equal the initial output (verifies `prev` ref stability). */
  readonly equivalentUpdate: readonly TIn[];
  /** A mutation whose derived output MUST differ (positive reactivity control). */
  readonly changingUpdate: readonly TIn[];
  /** Compare element equality for reference oracle. Default `Object.is`. */
  readonly elementEquals?: (a: TOut, b: TOut) => boolean;
}

/**
 * Formal contract verifier for derived array composables:
 * 1. Initial output equals `reference(initial)`.
 * 2. Updating source to `equivalentUpdate` preserves exact `Object.is` reference
 *    identity and triggers 0 downstream notifications (`expectStableRef`).
 * 3. Updating source to `changingUpdate` triggers downstream subscribers
 *    (`expectReactiveChange`) and matches `reference(changingUpdate)`.
 */
export function verifyDerivedArrayContract<TIn, TOut>(options: DerivedArrayContractOptions<TIn, TOut>): void {
  const {
    name,
    initial,
    create,
    reference,
    equivalentUpdate,
    changingUpdate,
    elementEquals = Object.is,
  } = options;

  const scope = effectScope();
  try {
    const source = ref<TIn[]>([...initial]) as Ref<TIn[]>;
    const derived = scope.run(() => create(source))!;
    const read = () => (isRef(derived) ? derived.value : toValue(derived));

    const expectedInit = reference(initial);
    const actualInit = read();
    if (!shallowEqualArray(actualInit, expectedInit, elementEquals)) {
      fail(
        'DERIVED_ARRAY_ORACLE',
        `[${name}] Initial output mismatch: got ${JSON.stringify(actualInit)}, expected ${JSON.stringify(expectedInit)}`,
      );
    }

    const expectedEquiv = reference(equivalentUpdate);
    if (!shallowEqualArray(expectedInit, expectedEquiv, elementEquals)) {
      fail(
        'DERIVED_ARRAY_BAD_TEST',
        `[${name}] equivalentUpdate does not produce an equal reference result`,
      );
    }

    expectStableRef(
      derived,
      () => {
        source.value = [...equivalentUpdate];
      },
      `${name}: equivalent update preserves array identity`,
    );

    expectReactiveChange(
      derived,
      () => {
        source.value = [...changingUpdate];
      },
      `${name}: changing update notifies downstream`,
    );

    const expectedChanged = reference(changingUpdate);
    const actualChanged = read();
    if (!shallowEqualArray(actualChanged, expectedChanged, elementEquals)) {
      fail(
        'DERIVED_ARRAY_ORACLE',
        `[${name}] Changed output mismatch: got ${JSON.stringify(actualChanged)}, expected ${JSON.stringify(expectedChanged)}`,
      );
    }
  }
  finally {
    scope.stop();
  }
}
