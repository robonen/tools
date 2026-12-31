import { describe, expect, it } from 'vitest';
import { effectScope, ref, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { expectFanoutBudget, expectStableRef, measureReactivity } from '../../../../test/kit/reactivity';
import { useCalendar } from '../../../display/calendar/composables/useCalendar';
import { useCalendarCell, useCalendarCellTrigger, useCalendarGrid } from '../../../display/calendar/composables/useCalendarParts';
import { useRangeCalendar, useRangeCalendarCell } from '../../../display/range-calendar/composables/useRangeCalendar';
import { useSplitterGroup, useSplitterPanel, useSplitterResizeHandle } from '../../../display/splitter/composables/useSplitter';
import { useTabs } from '../../../disclosure/tabs/composables/useTabs';
import { useTabsContent } from '../../../disclosure/tabs/composables/useTabsContent';
import { useTabsTrigger } from '../../../disclosure/tabs/composables/useTabsTrigger';
import { useDateField, useDateFieldSegment } from '../../../forms/date-field/composables/useDateField';
import { useRating, useRatingItem } from '../../../forms/rating/composables/useRating';
import { useTimeField, useTimeFieldSegment } from '../../../forms/time-field/composables/useTimeField';
import { useTree } from '../../../navigation/tree/composables/useTree';
import { useTreeItem } from '../../../navigation/tree/composables/useTreeItem';
import { useAutocomplete } from '../../../selection/autocomplete/composables/useAutocomplete';
import { useListbox } from '../../../selection/listbox/composables/useListbox';
import { useListboxOption } from '../../../selection/listbox/composables/useListboxOption';
import { definePart, useElement } from '../definePart';
import { mergeParts } from '../mergeParts';

describe('reactivity stability & fanout gates (logic)', () => {
  it('definePart stabilizes equal bindings, plain style objects, and combined refs', () => {
    const scope = effectScope();
    const tick = ref(0);
    const active = ref(false);
    const onClick = () => {};
    const externalRef = () => {};

    let part!: ReturnType<typeof definePart>;
    scope.run(() => {
      const el = useElement<HTMLButtonElement>();
      part = definePart(() => {
        void tick.value;
        return {
          role: 'button',
          'data-state': active.value ? 'on' : 'off',
          style: { opacity: '1', pointerEvents: 'auto' },
          onClick,
          ref: externalRef,
        };
      }, el.setRef);
    });

    const initialStyle = part.value.style;
    const initialRef = part.value.ref;

    expectStableRef(part, () => {
      tick.value = 1;
      tick.value = 2;
    }, 'definePart no-op rebuild');

    const changed = measureReactivity(part, () => {
      active.value = true;
    });
    expect(changed.sameRef).toBe(false);
    expect(changed.downstreamTriggers).toBe(1);
    expect(part.value.style).toBe(initialStyle);
    expect(part.value.ref).toBe(initialRef);

    scope.stop();
  });

  it('definePart + mergeParts memoizes chained handlers, refs, and merged style/class arrays', () => {
    const scope = effectScope();
    const tick = ref(0);
    const h1 = () => {};
    const h2 = () => {};
    const r1 = () => {};
    const r2 = () => {};

    let merged!: ReturnType<typeof definePart>;
    scope.run(() => {
      merged = definePart(() => {
        void tick.value;
        return mergeParts(
          { class: 'a', style: { color: 'red' }, onClick: h1, ref: r1 },
          { class: 'b', style: { opacity: '1' }, onClick: h2, ref: r2 },
        );
      });
    });

    expectStableRef(merged, () => {
      tick.value = 1;
      tick.value = 2;
    }, 'mergeParts inside definePart');

    scope.stop();
  });

  it('useCalendar: same-month focus moves cause 0 grid rebuilds and <=2 cell trigger updates', () => {
    const { result, stop } = runComposable(() => {
      const cal = useCalendar({
        defaultPlaceholder: new Date(2026, 5, 10),
        defaultValue: new Date(2026, 5, 10),
        agent: false,
      });
      const gridPart = useCalendarGrid({ calendar: cal, month: () => cal.grid.value[0]!.value });
      const month = cal.grid.value[0]!;
      const cells = month.weeks.flat().map(day => useCalendarCell({ calendar: cal, grid: gridPart, date: day }));
      const triggers = month.weeks.flat().map(day => useCalendarCellTrigger({ calendar: cal, grid: gridPart, day }));
      return { cal, cells, triggers };
    });

    expectStableRef(result.cal.grid, () => {
      result.cal.setPlaceholder(new Date(2026, 5, 15), 'focus', 'user');
    }, 'calendar same-month grid');

    result.cal.focusedDate.value = new Date(2026, 5, 15);
    expectFanoutBudget(
      result.triggers.map(t => t.parts.trigger),
      () => {
        result.cal.focusedDate.value = new Date(2026, 5, 16);
      },
      2,
      'calendar focus fanout across 42 cells',
    );
    expectFanoutBudget(
      result.cells.map(c => c.parts.cell),
      () => {
        result.cal.focusedDate.value = new Date(2026, 5, 17);
      },
      0,
      'calendar cell part stability on focus move',
    );
    expectFanoutBudget(
      result.cells.map(c => c.parts.cell),
      () => {
        result.cal.setDate(new Date(2026, 5, 20));
      },
      2,
      'calendar selection fanout across 42 cells',
    );

    stop();
  });

  it('useRangeCalendar: hover step updates <=2 cell triggers and keeps valueBounds stable', () => {
    const { result, stop } = runComposable(() => {
      const cal = useRangeCalendar({
        defaultPlaceholder: new Date(2026, 5, 1),
        agent: false,
      });
      const month = cal.grid.value[0]!;
      const cells = month.weeks.flat().map(day => useRangeCalendarCell({ calendar: cal, date: day, month: month.value }));
      return { cal, cells };
    });

    result.cal.selectDate(new Date(2026, 5, 10));
    result.cal.hoveredDate.value = new Date(2026, 5, 14);

    expectStableRef(result.cal.valueBounds, () => {
      result.cal.hoveredDate.value = new Date(2026, 5, 15);
    }, 'range-calendar valueBounds during hover');

    expectFanoutBudget(
      result.cells.map(c => c.parts.trigger),
      () => {
        result.cal.hoveredDate.value = new Date(2026, 5, 16);
      },
      2,
      'range-calendar 1-day hover step fanout',
    );

    stop();
  });

  it('useTabs: switching active tab across 6 tabs updates <=2 trigger parts', () => {
    const { result, stop } = runComposable(() => {
      const tabs = useTabs<string>({ defaultValue: 't0' });
      const triggers: Array<ReturnType<typeof useTabsTrigger>> = [];
      for (let i = 0; i < 6; i++) {
        const val = `t${i}`;
        triggers.push(useTabsTrigger({ tabs, value: val }));
        useTabsContent({ tabs, value: val });
      }
      return { tabs, triggers };
    });

    expectFanoutBudget(
      result.triggers.map(t => t.parts.trigger),
      () => {
        result.tabs.select('t1');
      },
      2,
      'tabs trigger fanout on selection switch',
    );

    stop();
  });

  it('useTree: controlled equals avoids churn and item registration does not trigger sibling items', () => {
    const modelValue = shallowRef<string[]>(['a']);
    const expanded = shallowRef<string[]>(['a']);
    const data = [
      { id: 'a', label: 'A', children: [{ id: 'a1', label: 'A1' }] },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
    ];

    const { result, stop } = runComposable(() => {
      const tree = useTree({
        items: data,
        getKey: i => i.id,
        multiple: true,
        modelValue,
        expanded,
      });
      const itemA = useTreeItem({ tree, item: () => tree.flatItems.value[0]! });
      const itemB = useTreeItem({ tree, item: () => tree.flatItems.value[2]! });
      return { tree, itemA, itemB };
    });

    expectStableRef(result.tree.selectedKeys, () => {
      modelValue.value = ['a'];
    }, 'tree selectedKeys equal reassignment');
    expectStableRef(result.tree.expandedKeys, () => {
      expanded.value = ['a'];
    }, 'tree expandedKeys equal reassignment');

    expectStableRef(result.itemB.parts.item, () => {
      const cleanup = result.tree.registerItem({
        key: 'c',
        element: () => null,
        disabled: () => false,
        text: () => 'C',
      });
      cleanup();
    }, 'tree sibling registration isolation');
    expect(result.itemA.isSelected.value).toBe(true);

    stop();
  });

  it('useDateField & useTimeField: editing one segment causes 0 triggers on sibling segments', () => {
    const { result, stop } = runComposable(() => {
      const dateField = useDateField({ defaultValue: new Date(2026, 5, 10), agent: false });
      const yearSeg = useDateFieldSegment({ field: dateField, part: 'year' });
      const monthSeg = useDateFieldSegment({ field: dateField, part: 'month' });
      const daySeg = useDateFieldSegment({ field: dateField, part: 'day' });

      const timeField = useTimeField({
        defaultValue: { hour: 10, minute: 30, second: 15 },
        granularity: 'second',
        hourCycle: 24,
        agent: false,
      });
      const hourSeg = useTimeFieldSegment({ field: timeField, part: 'hour' });
      const minSeg = useTimeFieldSegment({ field: timeField, part: 'minute' });
      const secSeg = useTimeFieldSegment({ field: timeField, part: 'second' });

      return { dateField, yearSeg, monthSeg, daySeg, timeField, hourSeg, minSeg, secSeg };
    });

    expectStableRef(result.yearSeg.parts.segment, () => {
      result.dateField.stepSegment('day', 1);
    }, 'date-field year segment during day step');
    expectStableRef(result.monthSeg.parts.segment, () => {
      result.dateField.stepSegment('day', 1);
    }, 'date-field month segment during day step');
    expect(result.daySeg.descriptor.value?.value).toBe('12');

    expectStableRef(result.hourSeg.parts.segment, () => {
      result.timeField.stepSegment('minute', 1);
    }, 'time-field hour segment during minute step');
    expectStableRef(result.secSeg.parts.segment, () => {
      result.timeField.stepSegment('minute', 1);
    }, 'time-field second segment during minute step');
    expect(result.minSeg.descriptor.value?.value).toBe('32');

    stop();
  });

  it('useSplitter: fractional drag within same rounded percent causes 0 handle part triggers', () => {
    const { result, stop } = runComposable(() => {
      const group = useSplitterGroup({ defaultLayout: [50, 50] });
      useSplitterPanel({ group, id: 'p1', defaultSize: 50 });
      useSplitterPanel({ group, id: 'p2', defaultSize: 50 });
      const handle = useSplitterResizeHandle({ group, id: 'h1' });
      return { group, handle };
    });

    expectStableRef(result.handle.parts.handle, () => {
      result.group.setLayout([50.2, 49.8], { reason: 'drag', source: 'user' }, true);
      result.group.setLayout([50.4, 49.6], { reason: 'drag', source: 'user' }, true);
    }, 'splitter handle sub-percent drag');

    stop();
  });

  it('useAutocomplete, useRating, and useListbox satisfy stability & O(2) fanout budgets', () => {
    const { result, stop } = runComposable(() => {
      const auto = useAutocomplete({ options: ['Apple', 'Apricot', 'Banana'], defaultValue: 'A' });
      const rating = useRating({ max: 5, defaultValue: 1 });
      const stars: Array<ReturnType<typeof useRatingItem>> = [];
      for (let i = 1; i <= 5; i++)
        stars.push(useRatingItem({ rating, index: i }));

      const listbox = useListbox<string>({ defaultValue: 'opt-0' });
      const options: Array<ReturnType<typeof useListboxOption<string>>> = [];
      for (let i = 0; i < 10; i++)
        options.push(useListboxOption({ listbox, value: `opt-${i}` }));

      return { auto, rating, stars, listbox, options };
    });

    expectStableRef(result.auto.parts.clear, () => {
      result.auto.setValue('Ap');
      result.auto.setValue('App');
    }, 'autocomplete clearButton while non-empty');

    result.rating.setHover(2);
    expectStableRef(result.stars[4]!.parts.item, () => {
      result.rating.setHover(3);
    }, 'rating untouched star during hover');

    expectFanoutBudget(
      result.options.map(o => o.parts.option),
      () => {
        result.listbox.select('opt-1');
      },
      2,
      'listbox selection fanout across 10 options',
    );

    stop();
  });
});
