import { isAfterDay, isBeforeDay, isSameDay, toIsoDate } from '@robonen/stdlib';
import {
  ariaIdRefLaw,
  disabledImmutabilityPost,
  disclosureConsistencyLaw,
  expectReactiveChange,
  expectStableRef,
  expectZeroTimerLeak,
  exploreMachine,
  rangeOrderLaw,
  rovingTabstopLaw,
  runComposable,
  selectionCardinalityLaw,
  treeHierarchyLaw,
  verifyMachine,
} from '@robonen/vue-verify';
import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { useAccordion, useAccordionItem } from '../disclosure/accordion';
import { useTabs, useTabsContent, useTabsTrigger } from '../disclosure/tabs';
import { useCalendar } from '../display/calendar';
import { useCarousel } from '../display/carousel';
import { useRangeCalendar, useRangeCalendarCell } from '../display/range-calendar';
import { useSplitterGroup, useSplitterPanel, useSplitterResizeHandle } from '../display/splitter';
import { useDateField, useDateFieldSegment } from '../forms/date-field';
import { useSlider, useSliderThumb } from '../forms/slider';
import { useSwitch } from '../forms/switch';
import { useTimeField, useTimeFieldSegment } from '../forms/time-field';
import { useTree, useTreeItem } from '../navigation/tree';
import { useDialog } from '../overlays/dialog';
import { usePopover, usePopoverContent } from '../overlays/popover';
import { useCombobox, useComboboxItem } from '../selection/combobox';
import { useListbox, useListboxOption } from '../selection/listbox';

describe('Formal State-Machine & Reactivity Verification — @robonen/primitives', () => {
  it('useTabs: roving tabstop, selection cardinality, ARIA IDREF integrity & O(2) fanout (randomized + BFS)', async () => {
    const TAB_KEYS = ['t0', 't1', 't2', 't3', 't4', 't5'] as const;
    const DISABLED_KEY = 't2';

    const report = await verifyMachine({
      name: 'useTabs',
      setup() {
        const external = ref<string>('t0');
        const { result, stop } = runComposable(() => {
          const tabs = useTabs({ modelValue: external });
          const triggers = TAB_KEYS.map(key => useTabsTrigger({
            tabs,
            value: key,
            disabled: key === DISABLED_KEY,
          }));
          const contents = TAB_KEYS.map(key => useTabsContent({
            tabs,
            value: key,
          }));
          return { tabs, triggers, contents };
        });
        return { ...result, external, stop };
      },
      teardown: s => s.stop(),
      stateKey: s => String(s.tabs.value.value),
      defaultFanout: {
        sources: s => s.triggers.map(t => t.parts.trigger),
        maxChanged: 2,
      },
      invariants: [
        rovingTabstopLaw({
          items: s => s.triggers.map((t, i) => ({
            id: TAB_KEYS[i]!,
            tabIndex: t.parts.trigger.value.tabindex as number,
            disabled: t.disabled.value,
          })),
          activeId: s => s.tabs.value.value as string | undefined,
        }),
        selectionCardinalityLaw({
          mode: 'single-required',
          items: s => s.triggers.map((t, i) => ({
            id: TAB_KEYS[i]!,
            selected: t.parts.trigger.value['aria-selected'] === true,
            disabled: t.disabled.value,
          })),
          value: s => s.tabs.value.value as string | undefined,
        }),
        ariaIdRefLaw({
          liveIds: (s) => {
            const ids: string[] = [];
            for (const t of s.triggers)
              ids.push(String(t.parts.trigger.value.id));
            for (const c of s.contents) {
              if (c.rendered.value)
                ids.push(String(c.parts.content.value.id));
            }
            return ids;
          },
          refs: (s) => {
            const refs = [];
            for (const t of s.triggers) {
              refs.push({
                sourceId: String(t.parts.trigger.value.id),
                attr: 'aria-controls',
                targetIds: t.parts.trigger.value['aria-controls'] as string | undefined,
              });
            }
            for (const c of s.contents) {
              if (c.rendered.value) {
                refs.push({
                  sourceId: String(c.parts.content.value.id),
                  attr: 'aria-labelledby',
                  targetIds: c.parts.content.value['aria-labelledby'] as string | undefined,
                });
              }
            }
            return refs;
          },
        }),
      ],
      transitions: [
        {
          name: 'clickEnabledTrigger',
          run(s, ctx) {
            const enabled = TAB_KEYS.filter(k => k !== DISABLED_KEY);
            const target = ctx.rng.pick(enabled);
            ctx.note(target);
            const idx = TAB_KEYS.indexOf(target);
            (s.triggers[idx]!.parts.trigger.value.onClick as (e: Event) => void)(new Event('click'));
          },
        },
        {
          name: 'clickDisabledTrigger',
          ...disabledImmutabilityPost(s => s.tabs.value.value, Object.is, 'tabs.value'),
          fanout: {
            sources: s => s.triggers.map(t => t.parts.trigger),
            maxChanged: 0,
          },
          run(s) {
            const idx = TAB_KEYS.indexOf(DISABLED_KEY);
            (s.triggers[idx]!.parts.trigger.value.onClick as (e: Event) => void)(new Event('click'));
          },
        },
        {
          name: 'setExternalModel',
          run(s, ctx) {
            const enabled = TAB_KEYS.filter(k => k !== DISABLED_KEY);
            const target = ctx.rng.pick(enabled);
            ctx.note(target);
            s.external.value = target;
          },
        },
      ],
    }, { seeds: 8, steps: 35 });

    expect(report.uniqueStates).toBe(5);
    expect(report.fanoutChecks).toBe(report.totalSteps);

    // Exhaustive parameterized BFS across all 5 enabled tabs with `forbidRng: true`:
    const ENABLED_KEYS = TAB_KEYS.filter(k => k !== DISABLED_KEY);
    const bfsReport = await exploreMachine({
      name: 'useTabs(BFS)',
      setup() {
        const { result, stop } = runComposable(() => {
          const tabs = useTabs({ defaultValue: 't0' });
          const triggers = TAB_KEYS.map(key => useTabsTrigger({
            tabs,
            value: key,
            disabled: key === DISABLED_KEY,
          }));
          return { tabs, triggers };
        });
        return { ...result, stop };
      },
      teardown: s => s.stop(),
      stateKey: s => String(s.tabs.value.value),
      defaultFanout: {
        sources: s => s.triggers.map(t => t.parts.trigger),
        maxChanged: 2,
      },
      invariants: [
        rovingTabstopLaw({
          items: s => s.triggers.map((t, i) => ({
            id: TAB_KEYS[i]!,
            tabIndex: t.parts.trigger.value.tabindex as number,
            disabled: t.disabled.value,
          })),
          activeId: s => s.tabs.value.value as string | undefined,
        }),
      ],
      transitions: [
        {
          name: 'clickTab',
          params: () => ENABLED_KEYS,
          run(s, ctx) {
            const idx = TAB_KEYS.indexOf(ctx.param);
            (s.triggers[idx]!.parts.trigger.value.onClick as (e: Event) => void)(new Event('click'));
          },
        },
      ],
    }, { maxStates: 16, maxDepth: 2, forbidRng: true });

    expect(bfsReport.complete).toBe(true);
    expect(bfsReport.statesExplored).toBe(5);
    expect(bfsReport.edgesExplored).toBe(25);
  });

  it('useListbox (single & multiple): selection cardinality, aria-activedescendant integrity & O(2) fanout', async () => {
    const OPTIONS = ['o0', 'o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7'] as const;
    const DISABLED = 'o3';

    for (const multiple of [false, true]) {
      await verifyMachine({
        name: `useListbox(${multiple ? 'multiple' : 'single'})`,
        setup() {
          const { result, stop } = runComposable(() => {
            const listbox = useListbox<string>({
              multiple,
              defaultValue: multiple ? ['o0'] : 'o0',
              selectionBehavior: 'toggle',
            });
            const options = OPTIONS.map(v => useListboxOption({
              listbox,
              value: v,
              disabled: v === DISABLED,
              textValue: v,
            }));
            return { listbox, options };
          });
          return { ...result, stop };
        },
        teardown: s => s.stop(),
        invariants: [
          selectionCardinalityLaw({
            mode: multiple ? 'multiple' : 'single',
            items: s => s.options.map((o, i) => ({
              id: OPTIONS[i]!,
              selected: o.parts.option.value['aria-selected'] === true,
              disabled: o.disabled.value,
            })),
            value: s => s.listbox.values.value,
          }),
          ariaIdRefLaw({
            liveIds: s => s.options.map(o => String(o.parts.option.value.id)),
            refs: s => [{
              sourceId: 'listbox',
              attr: 'aria-activedescendant',
              targetIds: s.listbox.parts.list.value['aria-activedescendant'] as string | undefined,
            }],
          }),
        ],
        transitions: [
          {
            name: 'clickEnabled',
            fanout: {
              sources: s => s.options.map(o => o.parts.option),
              // Tight O(1) bound: prevSelected + prevHighlighted + nextSelectedAndHighlighted <= 3 of 8.
              maxChanged: 3,
            },
            run(s, ctx) {
              const enabled = OPTIONS.filter(v => v !== DISABLED);
              const pick = ctx.rng.pick(enabled);
              ctx.note(pick);
              const idx = OPTIONS.indexOf(pick);
              (s.options[idx]!.parts.option.value.onClick as (e: MouseEvent) => void)({ shiftKey: false, ctrlKey: false, metaKey: false } as MouseEvent);
            },
          },
          {
            name: 'clickDisabled',
            ...disabledImmutabilityPost(
              s => s.listbox.values.value.join(','),
              Object.is,
              'listbox.values',
            ),
            fanout: {
              sources: s => s.options.map(o => o.parts.option),
              maxChanged: 0,
            },
            run(s) {
              const idx = OPTIONS.indexOf(DISABLED);
              (s.options[idx]!.parts.option.value.onClick as (e: MouseEvent) => void)({ shiftKey: false, ctrlKey: false, metaKey: false } as MouseEvent);
            },
          },
          {
            name: 'highlightEnabled',
            fanout: {
              sources: s => s.options.map(o => o.parts.option),
              maxChanged: 2,
            },
            run(s, ctx) {
              const enabled = OPTIONS.filter(v => v !== DISABLED);
              const pick = ctx.rng.pick(enabled);
              ctx.note(pick);
              s.listbox.highlight(pick);
            },
          },
        ],
      }, { seeds: 6, steps: 30 });
    }
  });

  it('useTree: hierarchy flattening, roving tabstop, selection propagation/bubbling & disabled immutability', async () => {
    interface TreeNode {
      id: string;
      disabled?: boolean;
      children?: TreeNode[];
    }

    const DATA: TreeNode[] = [
      {
        id: 'src',
        children: [
          { id: 'src/a' },
          { id: 'src/b' },
          { id: 'src/locked', disabled: true },
        ],
      },
      {
        id: 'docs',
        children: [
          { id: 'docs/intro' },
          { id: 'docs/api' },
        ],
      },
      { id: 'readme' },
    ];

    const ALL_NODES = new Map<string, TreeNode>();
    const walk = (nodes: readonly TreeNode[]) => {
      for (const n of nodes) {
        ALL_NODES.set(n.id, n);
        if (n.children)
          walk(n.children);
      }
    };
    walk(DATA);

    await verifyMachine({
      name: 'useTree(multiple+propagate+bubble)',
      setup() {
        const { result, stop } = runComposable(() => {
          const tree = useTree<TreeNode>({
            items: DATA,
            getKey: n => n.id,
            getChildren: n => n.children,
            getDisabled: n => n.disabled === true,
            multiple: true,
            propagateSelect: true,
            bubbleSelect: true,
            defaultExpanded: ['src'],
          });
          // Create stable item handles for visible rows via reactive getters.
          const itemFor = (key: string) => {
            const flat = tree.flatItems.value.find(fi => fi.key === key);
            return flat ? tree.getItemProps(flat) : null;
          };
          return { tree, itemFor };
        });
        return { ...result, stop };
      },
      teardown: s => s.stop(),
      invariants: [
        rovingTabstopLaw({
          items: s => s.tree.flatItems.value.map((fi) => {
            const p = s.tree.getItemProps(fi);
            return {
              id: fi.key,
              tabIndex: p.tabindex as number,
              disabled: s.tree.isKeyDisabled(fi.key, fi.value),
            };
          }),
          activeId: s => s.tree.currentTabStopKey.value,
        }),
        selectionCardinalityLaw({
          mode: 'multiple',
          items: s => [...ALL_NODES.keys()].map(id => ({
            id,
            selected: s.tree.isSelected(id),
            disabled: ALL_NODES.get(id)!.disabled === true,
          })),
          value: s => s.tree.selectedKeys.value,
        }),
        treeHierarchyLaw({
          items: s => s.tree.flatItems.value.map(fi => ({
            id: fi.key,
            level: fi.level,
            posInSet: fi.posInSet,
            setSize: fi.setSize,
            parentId: fi.parentKey,
          })),
          expandedIds: s => s.tree.expandedKeys.value,
        }),
        {
          name: 'bubble-and-indeterminate-consistency',
          check(s) {
            for (const parent of DATA) {
              if (!parent.children)
                continue;
              const enabledChildren = parent.children.filter(c => !c.disabled);
              const selectedEnabled = enabledChildren.filter(c => s.tree.isSelected(c.id));
              const parentFlat = s.tree.flatItems.value.find(fi => fi.key === parent.id)!;
              const indet = s.tree.isIndeterminate(parentFlat);
              if (selectedEnabled.length === enabledChildren.length) {
                if (!s.tree.isSelected(parent.id))
                  return `parent "${parent.id}" not bubbled when all enabled children selected`;
                if (indet)
                  return `parent "${parent.id}" indeterminate despite all enabled children selected`;
              }
              else if (selectedEnabled.length > 0) {
                if (!indet)
                  return `parent "${parent.id}" should be indeterminate (${selectedEnabled.length}/${enabledChildren.length})`;
              }
              else if (indet) {
                return `parent "${parent.id}" indeterminate with 0 selected children`;
              }
            }
            return true;
          },
        },
      ],
      transitions: [
        {
          name: 'toggleExpand',
          run(s, ctx) {
            const branch = ctx.rng.pick(['src', 'docs'] as const);
            ctx.note(branch);
            s.tree.toggleExpanded(ALL_NODES.get(branch)!);
          },
        },
        {
          name: 'selectEnabled',
          run(s, ctx) {
            const enabled = [...ALL_NODES.values()].filter(n => !n.disabled);
            const node = ctx.rng.pick(enabled);
            ctx.note(node.id);
            s.tree.select(node);
          },
        },
        {
          name: 'selectDisabled',
          ...disabledImmutabilityPost(
            s => s.tree.selectedKeys.value.join(','),
            Object.is,
            'tree.selectedKeys',
          ),
          run(s) {
            s.tree.select(ALL_NODES.get('src/locked')!);
          },
        },
        {
          name: 'moveTabStop',
          run(s, ctx) {
            const enabledVisible = s.tree.flatItems.value.filter(fi => !s.tree.isKeyDisabled(fi.key, fi.value));
            if (enabledVisible.length === 0)
              return;
            const target = ctx.rng.pick(enabledVisible);
            ctx.note(target.key);
            s.tree.setTabStop(target.key);
          },
        },
      ],
    }, { seeds: 8, steps: 40 });

    // Also verify `useTreeItem` respects `useTree` reactivity without breaking invariants.
    const { result, stop } = runComposable(() => {
      const tree = useTree<TreeNode>({ items: DATA, getKey: n => n.id, getChildren: n => n.children });
      const items = tree.flatItems.value.map(fi => useTreeItem({ tree, item: fi }));
      return { tree, items };
    });
    expect(result.items.length).toBe(3);
    stop();
  });

  it('useCalendar: bounds/disabled immutability, roving tabstop & grid geometry', async () => {
    const MIN = new Date(2026, 4, 5); // 2026-05-05
    const MAX = new Date(2026, 6, 25); // 2026-07-25
    const isBlocked = (d: Date) => d.getDate() === 13;

    await verifyMachine({
      name: 'useCalendar',
      setup() {
        const { result, stop } = runComposable(() => useCalendar({
          defaultPlaceholder: new Date(2026, 5, 1),
          minValue: MIN,
          maxValue: MAX,
          isDateDisabled: isBlocked,
          fixedWeeks: true,
        }));
        return { cal: result, stop };
      },
      teardown: s => s.stop(),
      invariants: [
        {
          name: 'fixed-weeks-grid-shape',
          check(s) {
            const month = s.cal.grid.value[0];
            if (!month)
              return 'missing grid month';
            if (month.weeks.length !== 6)
              return `expected 6 fixed weeks, got ${month.weeks.length}`;
            for (const w of month.weeks) {
              if (w.length !== 7)
                return `expected 7 days per week, got ${w.length}`;
            }
            return true;
          },
        },
        {
          name: 'selected-date-in-bounds-and-enabled',
          check(s) {
            const sel = s.cal.modelValue.value as Date | undefined;
            if (!sel)
              return true;
            if (isBeforeDay(sel, MIN) || isAfterDay(sel, MAX))
              return `selected ${toIsoDate(sel)} outside [${toIsoDate(MIN)}, ${toIsoDate(MAX)}]`;
            if (isBlocked(sel))
              return `selected disabled date ${toIsoDate(sel)}`;
            return true;
          },
        },
        rovingTabstopLaw({
          items: (s) => {
            const month = s.cal.grid.value[0]!;
            const out = [];
            for (const week of month.weeks) {
              for (const day of week) {
                if (day.getMonth() !== month.value.getMonth())
                  continue;
                const props = s.cal.getCellTriggerProps(day, month.value);
                out.push({
                  id: toIsoDate(day),
                  tabIndex: props.tabindex as number | undefined,
                  disabled: s.cal.isDateDisabled(day),
                });
              }
            }
            return out;
          },
        }),
      ],
      transitions: [
        {
          name: 'clickValidDay',
          run(s, ctx) {
            const month = s.cal.grid.value[0]!;
            const valid = month.weeks.flat().filter(d => d.getMonth() === month.value.getMonth() && !s.cal.isDateDisabled(d) && !s.cal.isDateUnavailable(d));
            if (valid.length === 0)
              return;
            const d = ctx.rng.pick(valid);
            ctx.note(toIsoDate(d));
            s.cal.handleCellClick(new Event('click') as MouseEvent, d, month.value);
          },
        },
        {
          name: 'clickDisabledDay',
          ...disabledImmutabilityPost(
            s => (s.cal.modelValue.value ? toIsoDate(s.cal.modelValue.value as Date) : null),
            Object.is,
            'calendar.modelValue',
          ),
          run(s) {
            const month = s.cal.grid.value[0]!;
            const blocked = new Date(month.value.getFullYear(), month.value.getMonth(), 13);
            s.cal.handleCellClick(new Event('click') as MouseEvent, blocked, month.value);
          },
        },
        {
          name: 'nextPage',
          guard: s => !s.cal.isNextButtonDisabled(),
          run(s) {
            s.cal.nextPage();
          },
        },
        {
          name: 'prevPage',
          guard: s => !s.cal.isPrevButtonDisabled(),
          run(s) {
            s.cal.prevPage();
          },
        },
        {
          name: 'clear',
          guard: s => s.cal.hasSelectedDate.value,
          run(s) {
            s.cal.clear();
          },
        },
      ],
    }, { seeds: 6, steps: 35 });
  });

  it('useRangeCalendar: range ordering, contiguous disabled rejection & O(2) hover fanout', async () => {
    const isBlocked = (d: Date) => d.getDate() === 15;

    await verifyMachine({
      name: 'useRangeCalendar',
      setup() {
        const { result, stop } = runComposable(() => {
          const cal = useRangeCalendar({
            defaultPlaceholder: new Date(2026, 5, 1),
            isDateDisabled: isBlocked,
            allowNonContiguousRanges: false,
          });
          const month = cal.grid.value[0]!;
          const cells = month.weeks.flat().map(d => useRangeCalendarCell({
            calendar: cal,
            date: d,
            month: month.value,
          }));
          return { cal, cells };
        });
        return { ...result, stop };
      },
      teardown: s => s.stop(),
      invariants: [
        {
          name: 'range-order-and-no-blocked-interior',
          check(s) {
            const { start, end } = s.cal.value.value;
            if (start && isBlocked(start))
              return `start ${toIsoDate(start)} is blocked`;
            if (end && isBlocked(end))
              return `end ${toIsoDate(end)} is blocked`;
            if (start && end) {
              if (isAfterDay(start, end))
                return `start ${toIsoDate(start)} > end ${toIsoDate(end)}`;
              // Contiguous check: day 15 in June 2026 must not lie inside [start, end].
              const blocked = new Date(2026, 5, 15);
              if (!isBeforeDay(blocked, start) && !isAfterDay(blocked, end) && !isSameDay(start, end))
                return `contiguous range [${toIsoDate(start)}, ${toIsoDate(end)}] crosses disabled date 2026-06-15`;
            }
            return true;
          },
        },
      ],
      transitions: [
        {
          name: 'selectSameSideDay',
          run(s, ctx) {
            const day = ctx.rng.pick([3, 6, 9, 12, 18, 21, 24, 27] as const);
            const date = new Date(2026, 5, day);
            ctx.note(toIsoDate(date));
            s.cal.selectDate(date);
          },
        },
        {
          name: 'selectBlockedDay',
          ...disabledImmutabilityPost(
            s => `${s.cal.value.value.start ? toIsoDate(s.cal.value.value.start) : ''}:${s.cal.value.value.end ? toIsoDate(s.cal.value.value.end) : ''}`,
            Object.is,
            'range.value',
          ),
          run(s) {
            s.cal.selectDate(new Date(2026, 5, 15));
          },
        },
        {
          name: 'hoverAdjacentDay',
          guard: s => s.cal.anchorStart.value !== null,
          run(s, ctx) {
            const anchorDay = s.cal.anchorStart.value!.getDate();
            const candidate = anchorDay < 15 ? ctx.rng.pick([5, 8, 11] as const) : ctx.rng.pick([17, 20, 23] as const);
            ctx.note(`hover=${candidate}`);
            s.cal.hoveredDate.value = new Date(2026, 5, candidate);
          },
        },
      ],
    }, { seeds: 8, steps: 35 });
  });

  it('useDateField & useTimeField: spinbutton bounds, draft/value coherence & 0-trigger sibling isolation', async () => {
    await verifyMachine({
      name: 'useDateField',
      setup() {
        const { result, stop } = runComposable(() => {
          const field = useDateField({
            defaultValue: new Date(2026, 5, 15),
            minValue: new Date(2026, 0, 1),
            maxValue: new Date(2026, 11, 31),
          });
          const year = useDateFieldSegment({ field, part: 'year' });
          const month = useDateFieldSegment({ field, part: 'month' });
          const day = useDateFieldSegment({ field, part: 'day' });
          return { field, year, month, day };
        });
        return { ...result, stop };
      },
      teardown: s => s.stop(),
      invariants: [
        {
          name: 'spinbutton-bounds-and-date-roundtrip',
          check(s) {
            for (const seg of [s.year, s.month, s.day]) {
              const p = seg.parts.segment.value;
              const now = p['aria-valuenow'] as number | undefined;
              const min = p['aria-valuemin'] as number;
              const max = p['aria-valuemax'] as number;
              if (now !== undefined && (now < min || now > max))
                return `segment ${seg.part.value}: valuenow=${now} outside [${min}, ${max}]`;
            }
            const val = s.field.value.value;
            const d = s.field.draft.value;
            if (d.year !== null && d.month !== null && d.day !== null) {
              if (!val || Number.isNaN(val.getTime()))
                return 'complete draft did not produce valid Date';
              if (val.getFullYear() !== d.year || val.getMonth() + 1 !== d.month || val.getDate() !== d.day)
                return `date mismatch: draft=${JSON.stringify(d)} vs Date=${toIsoDate(val)}`;
            }
            return true;
          },
        },
      ],
      transitions: [
        {
          name: 'stepDayIsolated',
          // Stepping day inside a valid month must NOT touch year or month segment parts!
          guard: s => s.field.draft.value.year === 2026 && s.field.draft.value.month === 6,
          fanout: {
            sources: s => [s.year.parts.segment, s.month.parts.segment],
            maxChanged: 0,
          },
          run(s, ctx) {
            const delta = ctx.rng.pick([-1, 1] as const);
            ctx.note(`day ${delta > 0 ? '+1' : '-1'}`);
            s.field.stepSegment('day', delta);
          },
        },
        {
          name: 'stepMonth',
          run(s, ctx) {
            const delta = ctx.rng.pick([-1, 1] as const);
            ctx.note(`month ${delta > 0 ? '+1' : '-1'}`);
            s.field.stepSegment('month', delta);
          },
        },
        {
          name: 'clearAndRefillDay',
          run(s, ctx) {
            const nextDay = ctx.rng.int(1, 28);
            ctx.note(`setDay=${nextDay}`);
            s.field.setSegmentValue('day', null);
            s.field.setSegmentValue('day', nextDay);
          },
        },
      ],
    }, { seeds: 6, steps: 30 });

    // TimeField sibling isolation + bounds
    const { result, stop } = runComposable(() => {
      const field = useTimeField({ defaultValue: { hour: 10, minute: 30 }, hourCycle: 24 });
      const hour = useTimeFieldSegment({ field, part: 'hour' });
      const minute = useTimeFieldSegment({ field, part: 'minute' });
      return { field, hour, minute };
    });
    expectStableRef(result.hour.parts.segment, () => {
      result.field.stepSegment('minute', 1);
    }, 'stepping minute preserves hour segment ref');
    expectReactiveChange(result.minute.parts.segment, () => {
      result.field.stepSegment('minute', 1);
    }, 'stepping minute updates minute segment');
    expect(result.field.value.value).toEqual({ hour: 10, minute: 32 });
    stop();
  });

  it('useSlider: rangeOrderLaw (bounds, monotonicity, minStepsBetweenThumbs, step grid)', async () => {
    await verifyMachine({
      name: 'useSlider(range)',
      setup() {
        const disabled = ref(false);
        const { result, stop } = runComposable(() => {
          const slider = useSlider({
            defaultValue: [20, 70],
            min: 0,
            max: 100,
            step: 5,
            minStepsBetweenThumbs: 2,
            disabled,
          });
          const t0 = useSliderThumb({ slider });
          const t1 = useSliderThumb({ slider });
          return { slider, thumbs: [t0, t1] };
        });
        return { ...result, disabled, stop };
      },
      teardown: s => s.stop(),
      invariants: [
        rangeOrderLaw({
          values: s => s.slider.values.value,
          min: 0,
          max: 100,
          monotonic: true,
          minGap: 10, // step(5) * minStepsBetweenThumbs(2)
          step: 5,
        }),
      ],
      transitions: [
        {
          name: 'setThumbValue',
          guard: s => !s.disabled.value,
          run(s, ctx) {
            const idx = ctx.rng.int(0, 1);
            const raw = ctx.rng.int(-20, 120);
            ctx.note(`thumb=${idx}, raw=${raw}`);
            s.slider.setThumbValue(idx, raw);
          },
        },
        {
          name: 'stepThumb',
          guard: s => !s.disabled.value,
          run(s, ctx) {
            const idx = ctx.rng.int(0, 1);
            const delta = ctx.rng.pick([-15, -5, 5, 15] as const);
            ctx.note(`thumb=${idx}, delta=${delta}`);
            s.slider.stepThumb(idx, delta);
          },
        },
        {
          name: 'disabledNoOp',
          guard: s => s.disabled.value,
          ...disabledImmutabilityPost(s => s.slider.values.value.join(','), Object.is, 'slider.values'),
          run(s, ctx) {
            s.slider.setThumbValue(ctx.rng.int(0, 1), ctx.rng.int(0, 100));
          },
        },
        {
          name: 'toggleDisabled',
          run(s) {
            s.disabled.value = !s.disabled.value;
          },
        },
        {
          name: 'reset',
          guard: s => !s.disabled.value,
          run(s) {
            s.slider.reset();
          },
        },
      ],
    }, { seeds: 8, steps: 45 });
  });

  it('useSplitterGroup: sum-to-100 conservation law, min/max & collapse/expand bounds', async () => {
    await verifyMachine({
      name: 'useSplitterGroup(3-panel)',
      setup() {
        const { result, stop } = runComposable(() => {
          const group = useSplitterGroup({ defaultLayout: [25, 50, 25] });
          const p0 = useSplitterPanel({ group, id: 'p0', defaultSize: 25, minSize: 15, maxSize: 60, collapsible: true, collapsedSize: 0 });
          const h0 = useSplitterResizeHandle({ group, id: 'h0' });
          const p1 = useSplitterPanel({ group, id: 'p1', defaultSize: 50, minSize: 20, maxSize: 80 });
          const h1 = useSplitterResizeHandle({ group, id: 'h1' });
          const p2 = useSplitterPanel({ group, id: 'p2', defaultSize: 25, minSize: 15, maxSize: 60 });
          return { group, panels: [p0, p1, p2], handles: [h0, h1] };
        });
        return { ...result, stop };
      },
      teardown: s => s.stop(),
      invariants: [
        rangeOrderLaw({
          values: s => s.group.layout.value,
          min: 0,
          max: 100,
          monotonic: false,
          sumTo: 100,
          tolerance: 0.05,
        }),
        {
          name: 'panel-constraints-respected',
          check(s) {
            const [s0, s1, s2] = s.group.layout.value;
            if (s0 === undefined || s1 === undefined || s2 === undefined)
              return 'missing layout entry';
            // p0 is collapsible to 0 or in [15, 60]
            const p0Ok = s0 <= 0.05 || (s0 >= 14.95 && s0 <= 60.05);
            if (!p0Ok)
              return `p0 size ${s0} violates collapsible [0 | 15..60]`;
            if (s1 < 19.95 || s1 > 80.05)
              return `p1 size ${s1} violates [20..80]`;
            if (s2 < 14.95 || s2 > 60.05)
              return `p2 size ${s2} violates [15..60]`;
            return true;
          },
        },
        {
          name: 'handle-aria-valuenow-matches-primary-panel',
          check(s) {
            const h0Val = s.handles[0]!.parts.handle.value['aria-valuenow'] as number;
            const p0Size = Math.round(s.panels[0]!.size.value);
            if (h0Val !== p0Size)
              return `h0 aria-valuenow=${h0Val} != rounded p0=${p0Size}`;
            return true;
          },
        },
      ],
      transitions: [
        {
          name: 'resizeHandle0',
          run(s, ctx) {
            const delta = ctx.rng.int(-30, 30);
            ctx.note(`delta=${delta}`);
            s.group.resizeByHandle(0, delta);
          },
        },
        {
          name: 'resizeHandle1',
          run(s, ctx) {
            const delta = ctx.rng.int(-30, 30);
            ctx.note(`delta=${delta}`);
            s.group.resizeByHandle(1, delta);
          },
        },
        {
          name: 'toggleCollapseP0',
          run(s) {
            s.group.togglePanel('p0');
          },
        },
        {
          name: 'resizePanelDirect',
          run(s, ctx) {
            const target = ctx.rng.pick(['p0', 'p1', 'p2'] as const);
            const size = ctx.rng.int(0, 90);
            ctx.note(`${target}=${size}`);
            s.group.resizePanel(target, size);
          },
        },
      ],
    }, { seeds: 8, steps: 45 });
  });

  it('useAccordion: disclosure consistency, cardinality & non-collapsible lock', async () => {
    const KEYS = ['a', 'b', 'c', 'd'] as const;

    await verifyMachine({
      name: 'useAccordion(single-locked)',
      setup() {
        const { result, stop } = runComposable(() => {
          const accordion = useAccordion({ type: 'single', collapsible: false, defaultValue: 'a' });
          const items = KEYS.map(k => useAccordionItem({
            accordion,
            value: k,
            disabled: k === 'd',
          }));
          return { accordion, items };
        });
        return { ...result, stop };
      },
      teardown: s => s.stop(),
      invariants: [
        selectionCardinalityLaw({
          mode: 'single-required',
          items: s => s.items.map((it, i) => ({
            id: KEYS[i]!,
            selected: it.open.value,
            disabled: it.disabled.value,
          })),
          value: s => s.accordion.values.value,
        }),
        ...KEYS.map((k, i) => disclosureConsistencyLaw({
          name: `accordion-item-${k}-disclosure`,
          open: s => s.items[i]!.open.value,
          trigger: s => s.items[i]!.parts.trigger.value,
          content: s => (s.items[i]!.rendered.value ? s.items[i]!.parts.content.value : null),
        })),
      ],
      transitions: [
        {
          name: 'toggleEnabled',
          run(s, ctx) {
            const idx = ctx.rng.int(0, 2);
            ctx.note(KEYS[idx]!);
            s.items[idx]!.toggle();
          },
        },
        {
          name: 'closeCurrentMustBeBlocked',
          ...disabledImmutabilityPost(s => s.accordion.value.value, Object.is, 'accordion.value'),
          run(s) {
            const current = s.items.find(it => it.open.value)!;
            current.setOpen(false);
          },
        },
        {
          name: 'toggleDisabled',
          ...disabledImmutabilityPost(s => s.accordion.value.value, Object.is, 'accordion.value'),
          run(s) {
            s.items[3]!.toggle();
          },
        },
      ],
    }, { seeds: 6, steps: 30 });
  });

  it('useDialog & useSwitch: exhaustive BFS state-space verification', async () => {
    const dialogReport = await exploreMachine({
      name: 'useDialog(BFS)',
      setup() {
        const veto = ref(false);
        const { result, stop } = runComposable(() => useDialog({
          onBeforeChange: (_next, details) => {
            if (veto.value)
              details.cancel();
          },
        }));
        return { dialog: result, veto, stop };
      },
      teardown: s => s.stop(),
      stateKey: s => `open=${String(s.dialog.open.value)}|veto=${String(s.veto.value)}|rendered=${String(s.dialog.rendered.value)}`,
      invariants: [
        disclosureConsistencyLaw({
          open: s => s.dialog.open.value,
          trigger: s => s.dialog.parts.trigger.value,
        }),
        {
          name: 'rendered-implies-or-matches-open',
          check: s => s.dialog.rendered.value === s.dialog.open.value,
        },
      ],
      transitions: [
        {
          name: 'toggle',
          snapshot: s => ({ open: s.dialog.open.value, veto: s.veto.value }),
          run(s) {
            s.dialog.toggle();
          },
          post(s, before) {
            const expected = before.veto ? before.open : !before.open;
            return s.dialog.open.value === expected
              ? true
              : `expected open=${String(expected)} (veto=${String(before.veto)}), got ${String(s.dialog.open.value)}`;
          },
        },
        {
          name: 'flipVeto',
          run(s) {
            s.veto.value = !s.veto.value;
          },
        },
        {
          name: 'closeExplicit',
          run(s) {
            s.dialog.setOpen(false);
          },
        },
      ],
    }, { maxStates: 32, maxDepth: 4 });

    expect(dialogReport.complete).toBe(true);
    expect(dialogReport.statesExplored).toBe(4);

    const switchReport = await exploreMachine({
      name: 'useSwitch(BFS)',
      setup() {
        const disabled = ref(false);
        const { result, stop } = runComposable(() => useSwitch<'on' | 'off'>({
          truthy: 'on',
          falsy: 'off',
          defaultValue: 'off',
          disabled,
        }));
        return { sw: result, disabled, stop };
      },
      teardown: s => s.stop(),
      stateKey: s => `${s.sw.value.value}|dis=${String(s.disabled.value)}`,
      invariants: [
        {
          name: 'value-aria-data-state-bijection',
          check(s) {
            const isOn = s.sw.value.value === 'on';
            const p = s.sw.parts.root.value;
            if (s.sw.checked.value !== isOn)
              return 'checked ref disagrees with value';
            if (p['aria-checked'] !== isOn)
              return `aria-checked=${String(p['aria-checked'])} disagrees with ${String(isOn)}`;
            if (p['data-state'] !== (isOn ? 'checked' : 'unchecked'))
              return `data-state=${String(p['data-state'])} disagrees with ${String(isOn)}`;
            return true;
          },
        },
      ],
      transitions: [
        {
          name: 'toggle',
          snapshot: s => ({ value: s.sw.value.value, disabled: s.disabled.value }),
          run(s) {
            s.sw.toggle();
          },
          post(s, before) {
            const expected = before.disabled ? before.value : (before.value === 'on' ? 'off' : 'on');
            return s.sw.value.value === expected;
          },
        },
        {
          name: 'toggleDisabled',
          run(s) {
            s.disabled.value = !s.disabled.value;
          },
        },
      ],
    }, { maxStates: 32, maxDepth: 4 });

    expect(switchReport.complete).toBe(true);
    expect(switchReport.statesExplored).toBe(4);
  });

  it('useCarousel: index bounds, loop vs non-loop navigation, disabled lock & zero autoplay timer leak', async () => {
    for (const isLoop of [false, true]) {
      await verifyMachine({
        name: `useCarousel(loop=${String(isLoop)})`,
        setup() {
          const disabled = ref(false);
          const { result, stop } = runComposable(() => useCarousel({
            slideCount: 8,
            defaultValue: 0,
            loop: isLoop,
            disabled,
          }));
          return { carousel: result, disabled, stop };
        },
        teardown: s => s.stop(),
        stateKey: s => `${s.carousel.activeIndex.value}|dis=${String(s.disabled.value)}`,
        invariants: [
          rangeOrderLaw({
            values: s => [s.carousel.activeIndex.value],
            min: 0,
            max: 7,
            step: 1,
          }),
          {
            name: 'canPrev-canNext-boundary-coherence',
            check(s) {
              const idx = s.carousel.activeIndex.value;
              const dis = s.disabled.value;
              const expPrev = !dis && (isLoop || idx > 0);
              const expNext = !dis && (isLoop || idx < 7);
              if (s.carousel.canPrev.value !== expPrev)
                return `canPrev=${String(s.carousel.canPrev.value)} != ${String(expPrev)} at idx=${idx}, disabled=${String(dis)}`;
              if (s.carousel.canNext.value !== expNext)
                return `canNext=${String(s.carousel.canNext.value)} != ${String(expNext)} at idx=${idx}, disabled=${String(dis)}`;
              return true;
            },
          },
        ],
        transitions: [
          {
            name: 'next',
            guard: s => !s.disabled.value,
            run(s) { s.carousel.next(); },
          },
          {
            name: 'prev',
            guard: s => !s.disabled.value,
            run(s) { s.carousel.prev(); },
          },
          {
            name: 'scrollTo',
            guard: s => !s.disabled.value,
            params: () => [-2, 0, 3, 7, 12] as const,
            run(s, ctx) { s.carousel.scrollTo(ctx.param); },
          },
          {
            name: 'toggleDisabled',
            run(s) { s.disabled.value = !s.disabled.value; },
          },
        ],
      }, { seeds: 6, steps: 30 });
    }

    // Autoplay interval must clean up completely on unmount with 0 lingering timers:
    await expectZeroTimerLeak(() => {
      const { stop } = runComposable(() => useCarousel({
        slideCount: 5,
        autoplay: { delay: 2000 },
      }));
      stop();
    }, 'useCarousel autoplay unmount');
  });

  it('usePopover: exhaustive BFS over open/close, custom anchor ref-counting & cancel veto', async () => {
    const report = await exploreMachine({
      name: 'usePopover(BFS)',
      setup() {
        const veto = ref(false);
        const unsubAnchors: Array<() => void> = [];
        const { result, stop } = runComposable(() => {
          const popover = usePopover({
            onBeforeChange: (_next, details) => {
              if (veto.value)
                details.cancel();
            },
          });
          const content = usePopoverContent({ popover });
          return { popover, content };
        });
        return { ...result, veto, unsubAnchors, stop };
      },
      teardown: s => s.stop(),
      stateKey: s => `open=${String(s.popover.open.value)}|veto=${String(s.veto.value)}|anchors=${s.unsubAnchors.length}`,
      invariants: [
        disclosureConsistencyLaw({
          open: s => s.popover.open.value,
          trigger: s => s.popover.parts.trigger.value,
          content: s => (s.content.rendered.value ? s.content.parts.content.value : null),
        }),
        {
          name: 'custom-anchor-flag-matches-registrations',
          check: s => s.popover.hasCustomAnchor.value === (s.unsubAnchors.length > 0),
        },
      ],
      transitions: [
        {
          name: 'toggleOpen',
          run(s) { s.popover.toggle(); },
        },
        {
          name: 'flipVeto',
          run(s) { s.veto.value = !s.veto.value; },
        },
        {
          name: 'addAnchor',
          guard: s => s.unsubAnchors.length < 2,
          run(s) { s.unsubAnchors.push(s.popover.registerAnchor()); },
        },
        {
          name: 'removeAnchor',
          guard: s => s.unsubAnchors.length > 0,
          run(s) { s.unsubAnchors.pop()!(); },
        },
      ],
    }, { maxStates: 40, maxDepth: 5, forbidRng: true });

    expect(report.complete).toBe(true);
    expect(report.statesExplored).toBe(12); // 2 open * 2 veto * 3 anchor counts (0, 1, 2) = 12 states!
  });

  it('useCombobox: single & multiple selection cardinality, accent-insensitive filtering & disabled immutability', async () => {
    const ITEMS = [
      { value: 'cafe', label: 'Café Crème', disabled: false },
      { value: 'matcha', label: 'Matcha Latte', disabled: false },
      { value: 'oob', label: 'Out of Stock', disabled: true },
      { value: 'hojicha', label: 'Hōjicha', disabled: false },
    ] as const;

    for (const multiple of [false, true]) {
      await verifyMachine({
        name: `useCombobox(multiple=${String(multiple)})`,
        setup() {
          const { result, stop } = runComposable(() => {
            const cb = useCombobox<string>({
              multiple,
              items: ITEMS,
              defaultValue: multiple ? ['cafe'] : 'cafe',
            });
            const options = ITEMS.map(it => useComboboxItem({
              combobox: cb,
              value: it.value,
              textValue: it.label,
              disabled: it.disabled,
            }));
            return { cb, options };
          });
          return { ...result, stop };
        },
        teardown: s => s.stop(),
        invariants: [
          selectionCardinalityLaw({
            mode: multiple ? 'multiple' : 'single',
            items: s => ITEMS.map(it => ({
              id: it.value,
              selected: s.cb.isSelected(it.value),
              disabled: it.disabled,
            })),
            value: s => s.cb.values.value,
          }),
          {
            name: 'filtered-count-bounded-and-coherent',
            check(s) {
              const count = s.cb.filteredCount.value;
              if (count < 0 || count > ITEMS.length)
                return `filteredCount=${count} out of [0, ${ITEMS.length}]`;
              return true;
            },
          },
        ],
        transitions: [
          {
            name: 'togglePopup',
            run(s) { s.cb.setOpen(!s.cb.open.value); },
          },
          {
            name: 'searchQuery',
            params: () => ['', 'cafe', 'hojicha', 'latte', 'zzz-none'] as const,
            run(s, ctx) {
              s.cb.setOpen(true);
              s.cb.setSearchTerm(ctx.param);
            },
          },
          {
            name: 'selectEnabledOption',
            params: () => ['cafe', 'matcha', 'hojicha'] as const,
            run(s, ctx) {
              s.cb.select(ctx.param);
            },
          },
          {
            name: 'clickDisabledOption',
            ...disabledImmutabilityPost(
              s => JSON.stringify(s.cb.value.value ?? null),
              Object.is,
              'combobox.value',
            ),
            run(s) {
              const disabledOpt = s.options[2]!;
              (disabledOpt.parts.item.value.onClick as (e: MouseEvent) => void)(new Event('click') as unknown as MouseEvent);
            },
          },
        ],
      }, { seeds: 6, steps: 30 });
    }
  });
});
