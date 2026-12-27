import type { MaybeRefOrGetter } from 'vue';
import type { UseNavigationMenuReturn } from './useNavigationMenu';
import { computed, shallowRef, toValue, watch } from 'vue';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, useElement } from '../../../core/parts';

export interface UseNavigationMenuIndicatorOptions {
  /** The navigation menu whose active trigger this indicator tracks (`useNavigationMenu`). */
  menu: UseNavigationMenuReturn;
  /** Keep mounted regardless of visibility. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Decorative active-trigger highlight (`aria-hidden="true"`) that teleports
 * into `NavigationMenuList`'s positioned wrapper and exposes
 * `--primitives-navigation-menu-indicator-{size,position}` CSS variables.
 */
export function useNavigationMenuIndicator(options: UseNavigationMenuIndicatorOptions) {
  const { menu } = options;
  const element = useElement<HTMLElement>();
  const visible = computed(() => menu.value.value !== '');
  const presence = usePresence(visible);
  const rendered = computed(() => presence.isPresent.value || toValue(options.forceMount) === true);

  const rect = shallowRef<{ size: number; position: number } | undefined>();

  function measure() {
    const trigger = menu.activeTrigger.value;
    if (!trigger)
      return;

    if (menu.orientation.value === 'horizontal')
      rect.value = { size: trigger.offsetWidth, position: trigger.offsetLeft };
    else
      rect.value = { size: trigger.offsetHeight, position: trigger.offsetTop };
  }

  watch(
    () => [menu.activeTrigger.value, menu.indicatorTrack.value, menu.orientation.value] as const,
    ([trigger, track], _prev, onCleanup) => {
      measure();
      if (typeof ResizeObserver === 'undefined' || (!trigger && !track))
        return;

      const observer = new ResizeObserver(measure);
      if (trigger)
        observer.observe(trigger);
      if (track)
        observer.observe(track);
      onCleanup(() => observer.disconnect());
    },
    { immediate: true },
  );

  const indicatorStyle = computed(() => {
    const box = rect.value;
    if (!box)
      return undefined;
    return {
      '--primitives-navigation-menu-indicator-size': `${box.size}px`,
      '--primitives-navigation-menu-indicator-position': `${box.position}px`,
    };
  });

  const setIndicatorRef = (value: unknown) => {
    element.setRef(value);
    presence.setRef(value);
  };

  const indicator = definePart(() => ({
    'aria-hidden': 'true',
    'data-state': visible.value ? 'visible' : 'hidden',
    'data-orientation': menu.orientation.value,
    'data-primitives-navigation-menu-indicator': '',
    style: indicatorStyle.value,
  }), setIndicatorRef);

  return {
    visible,
    rendered,
    track: menu.indicatorTrack,
    element: element.el,
    parts: { indicator },
  };
}

export type UseNavigationMenuIndicatorReturn = ReturnType<typeof useNavigationMenuIndicator>;
