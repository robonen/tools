import type { MaybeRefOrGetter } from 'vue';
import type { CommandMembership } from './useCommand';
import { useId } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue } from 'vue';
import { definePart } from '../../../core/parts';

export interface UseCommandGroupOptions {
  /** The command palette this group belongs to (`useCommand`). */
  command: CommandMembership;
  /** Optional inline heading text. */
  heading?: MaybeRefOrGetter<string | undefined>;
  /** Stable identifier for the group. */
  value?: MaybeRefOrGetter<string | undefined>;
  /** Keep visible even when every item in the group is filtered out. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Labelled section (`role="group"`) that clusters related `CommandItem`s under
 * an optional `heading` prop or a `CommandGroupLabel` child, hiding itself
 * automatically when all of its items are filtered out.
 */
export function useCommandGroup(options: UseCommandGroupOptions) {
  const { command } = options;
  const id = useId(() => toValue(options.value), `${command.baseId.value}-group`);
  const headingId = useId(undefined, `${command.baseId.value}-group-heading`);
  const labelCount = shallowRef(0);
  const matchedCount = shallowRef(0);

  const headingText = computed(() => toValue(options.heading));
  const hasHeading = computed(() => Boolean(headingText.value) || labelCount.value > 0);
  const forceMount = computed(() => toValue(options.forceMount) === true);
  const visible = computed(() => forceMount.value || matchedCount.value > 0);

  const group = definePart(() => ({
    role: 'group',
    'aria-labelledby': hasHeading.value ? headingId.value : undefined,
    hidden: !visible.value ? true : undefined,
    'data-primitives-state': visible.value ? 'visible' : 'hidden',
    'data-primitives-command-group': '',
  }));

  const heading = definePart(() => ({
    id: headingId.value,
    'data-primitives-command-group-heading': '',
  }));

  return {
    id,
    headingId,
    headingText,
    labelCount,
    matchedCount,
    visible,
    forceMount,
    parts: { group, heading },
  };
}

export type UseCommandGroupReturn = ReturnType<typeof useCommandGroup>;

export interface UseCommandGroupLabelOptions {
  /** The parent command group (`useCommandGroup`). */
  group: UseCommandGroupReturn;
}

/** Registers a dedicated heading element for a `useCommandGroup`. */
export function useCommandGroupLabel(options: UseCommandGroupLabelOptions) {
  const { group } = options;
  group.labelCount.value++;
  onScopeDispose(() => {
    group.labelCount.value--;
  });

  return {
    parts: { label: group.parts.heading },
  };
}

export type UseCommandGroupLabelReturn = ReturnType<typeof useCommandGroupLabel>;
