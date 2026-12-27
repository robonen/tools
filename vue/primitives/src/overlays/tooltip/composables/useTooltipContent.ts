import type { MaybeRefOrGetter } from 'vue';
import type { UsePopperContentOptions } from '../../popper/composables/usePopperContent';
import type { PopperContentProps } from '../../popper/components/PopperContent.vue';
import type { UseTooltipReturn } from './useTooltip';
import { useEventListener } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { useDismissable } from '../../../core/behaviors/useDismissable';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { useGraceArea } from '../../../internal/utils/useGraceArea';
import { usePopperContent } from '../../popper/composables/usePopperContent';

type PopperOptions = Omit<UsePopperContentOptions, 'popper' | 'onPlaced'>;

/** Content options a provider sets for all its tooltips (`TooltipContent` props). */
export interface TooltipContentDefaults extends Partial<PopperContentProps> {
  /** The text screen readers get. @default the content's text */
  ariaLabel?: string;
}

export interface UseTooltipContentOptions extends PopperOptions {
  /** The tooltip this content belongs to (`useTooltip`). */
  tooltip: UseTooltipReturn;
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** The text screen readers get, for content that isn't plain text. @default the content's text */
  ariaLabel?: MaybeRefOrGetter<string | undefined>;
  /** It got its position. */
  onPlaced?: () => void;
  /** Escape pressed. `preventDefault()` keeps it open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** A pointer went down outside. `preventDefault()` keeps it open. */
  onPointerDownOutside?: (event: PointerEvent | MouseEvent) => void;
}

/** `--tooltip-*` names for the popper's variables (static: Vue skips the diff). */
const TOOLTIP_VARIABLES = Object.freeze({
  '--tooltip-content-transform-origin': 'var(--popper-transform-origin)',
  '--tooltip-content-available-width': 'var(--popper-available-width)',
  '--tooltip-content-available-height': 'var(--popper-available-height)',
  '--tooltip-trigger-width': 'var(--popper-anchor-width)',
  '--tooltip-trigger-height': 'var(--popper-anchor-height)',
});

/** Out of sight, still read by screen readers. */
const VISUALLY_HIDDEN = Object.freeze({
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: '0',
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: '0',
});

/**
 * The tooltip, placed against the trigger with `usePopperContent` (on top by
 * default): render the `wrapper` part with the `content` part inside it
 * while `rendered` is true, and the `label` part (`role="tooltip"`, hidden
 * from sight) with `labelText` inside the wrapper (or the content). The trigger is described
 * by the label: the content may hold markup, the description stays text.
 * Unless hovering it is disabled, the pointer can cross from the trigger to
 * it and stay. Carries the `--tooltip-*` variables.
 */
export function useTooltipContent(options: UseTooltipContentOptions) {
  const { tooltip } = options;
  const defaults = () => toValue(tooltip.provider.options.content);
  // A content option, else the provider's default.
  const option = <Key extends keyof PopperOptions & keyof TooltipContentDefaults>(key: Key) =>
    (() => toValue(options[key] as MaybeRefOrGetter<unknown>) ?? defaults()?.[key]) as PopperOptions[Key];

  const element = useElement<HTMLElement>();
  const labelElement = useElement<HTMLElement>();
  const presence = usePresence(tooltip.open);
  const rendered = computed(() => presence.isPresent.value || toValue(options.forceMount) === true);

  onScopeDispose(tooltip.registerPresence(() => presence.isPresent.value));

  // Behaviors run on the content while it is on screen, not while force-mounted and closed.
  const active = computed(() => (presence.isPresent.value ? element.el.value : null));

  const popperContent = usePopperContent({
    popper: tooltip.popper,
    side: () => toValue(options.side) ?? defaults()?.side ?? 'top',
    sideOffset: option('sideOffset'),
    sideFlip: option('sideFlip'),
    align: option('align'),
    alignOffset: option('alignOffset'),
    alignFlip: option('alignFlip'),
    avoidCollisions: option('avoidCollisions'),
    collisionBoundary: option('collisionBoundary'),
    collisionPadding: option('collisionPadding'),
    arrowPadding: option('arrowPadding'),
    hideShiftedArrow: option('hideShiftedArrow'),
    sticky: option('sticky'),
    hideWhenDetached: option('hideWhenDetached'),
    positionStrategy: option('positionStrategy'),
    updatePositionStrategy: option('updatePositionStrategy'),
    disableUpdateOnLayoutShift: option('disableUpdateOnLayoutShift'),
    prioritizePosition: option('prioritizePosition'),
    reference: option('reference'),
    onPlaced: () => options.onPlaced?.(),
  });

  // The visible text, taken when it appears (the label repeats it for screen readers).
  const contentText = shallowRef('');

  watch(active, (el) => {
    tooltip.contentElement.value = el;

    if (el) {
      contentText.value = [...el.childNodes]
        .filter(node => node !== labelElement.el.value && node.nodeType !== 8 /* comment: a fragment anchor */)
        .map(node => node.textContent ?? '')
        .join('')
        .trim();
    }
  }, { flush: 'post' });

  onScopeDispose(() => {
    if (tooltip.contentElement.value === element.el.value)
      tooltip.contentElement.value = null;
  });

  const labelText = computed(() => toValue(options.ariaLabel) ?? defaults()?.ariaLabel ?? contentText.value);

  const dismissable = useDismissable({
    element: active,
    onEscapeKeyDown: event => options.onEscapeKeyDown?.(event),
    onPointerDownOutside: (event) => {
      // A press on the trigger is the trigger's to handle.
      const trigger = tooltip.triggerElement.value;

      if (tooltip.disableClosingTrigger.value && trigger?.contains(event.target as Node))
        event.preventDefault();

      options.onPointerDownOutside?.(event);
    },
    onFocusOutside: event => event.preventDefault(),
    onDismiss: (reason, event) => tooltip.setOpen(false, { reason, source: 'user', event }),
  });

  // The pointer may cross to the tooltip and stay; leaving both for elsewhere closes it.
  const graceTrigger = computed(() => tooltip.triggerElement.value ?? undefined);
  const graceContent = computed(() => (tooltip.disableHoverableContent.value ? undefined : active.value ?? undefined));
  const { onPointerExit } = useGraceArea(graceTrigger, graceContent, tooltip.provider.isPointerInTransit);

  onPointerExit(() => tooltip.setOpen(false, { reason: 'leave', source: 'user' }));

  // Scrolling what holds the trigger moves the trigger away from the tooltip.
  useEventListener(() => (active.value ? globalThis.document : null), 'scroll', (event: Event) => {
    const target = event.target as Node | null;
    const trigger = tooltip.triggerElement.value;

    if (target && trigger && target.contains(trigger))
      tooltip.setOpen(false, { reason: 'scroll', source: 'user', event });
  }, { capture: true, passive: true });

  const content = definePart(() => mergeParts(popperContent.parts.content.value, {
    'data-state': tooltip.state.value,
    style: [TOOLTIP_VARIABLES, dismissable.style.value],
    ref: (value: unknown) => {
      element.setRef(value);
      presence.setRef(value);
    },
  }));

  const label = definePart(() => ({
    id: tooltip.contentId.value,
    role: 'tooltip',
    style: VISUALLY_HIDDEN,
  }), labelElement.setRef);

  return {
    rendered,
    element: element.el,
    /** The text of the label: `ariaLabel`, else the content's text. */
    labelText,
    /** The popper content (`usePopperContent`): the arrow (`usePopperArrow`) joins it. */
    popper: popperContent,
    parts: { wrapper: popperContent.parts.wrapper, content, label },
  };
}

export type UseTooltipContentReturn = ReturnType<typeof useTooltipContent>;
