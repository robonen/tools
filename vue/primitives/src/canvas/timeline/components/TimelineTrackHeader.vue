<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TimelineTrack as TimelineTrackData } from '../composables/utils';

/**
 * Track gutter header with mute / lock / solo toggle buttons and a drag-resize
 * affordance for the lane height.
 */
export interface TimelineTrackHeaderProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Minimum lane height (px) the resize drag clamps to. @default 24 */
  minHeight?: number;
  /** Maximum lane height (px) the resize drag clamps to. @default 320 */
  maxHeight?: number;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimelineTrackHeader } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelineTrackHeaderProps>(), {
  as: 'div',
  minHeight: 24,
  maxHeight: 320,
});

const api = useTimelineTrackHeader({
  minHeight: () => props.minHeight,
  maxHeight: () => props.maxHeight,
});

defineExpose({ element: api.element });

const {
  trackId,
  track,
  label,
  muted,
  locked,
  soloed,
  disabled,
  toggleMute,
  toggleLock,
  toggleSolo,
  setResizeRef,
  parts: { header },
} = api;

defineSlots<{
  default?: (props: {
    props: typeof header.value;
    track: TimelineTrackData | undefined;
    label: string | undefined;
    muted: boolean;
    locked: boolean;
    soloed: boolean;
    toggleMute: () => void;
    toggleLock: () => void;
    toggleSolo: () => void;
    setResizeRef: (node: unknown) => void;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="header">
    <slot
      :props="header"
      :track="track"
      :label="label"
      :muted="muted"
      :locked="locked"
      :soloed="soloed"
      :toggle-mute="toggleMute"
      :toggle-lock="toggleLock"
      :toggle-solo="toggleSolo"
      :set-resize-ref="setResizeRef"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="header" :ref="header.ref">
    <slot
      :props="header"
      :track="track"
      :label="label"
      :muted="muted"
      :locked="locked"
      :soloed="soloed"
      :toggle-mute="toggleMute"
      :toggle-lock="toggleLock"
      :toggle-solo="toggleSolo"
      :set-resize-ref="setResizeRef"
    >
      <span>{{ label }}</span>
      <button
        type="button"
        :aria-pressed="muted"
        :aria-label="`Mute ${label ?? trackId}`"
        :disabled="disabled"
        @click="toggleMute()"
      >
        M
      </button>
      <button
        type="button"
        :aria-pressed="soloed"
        :aria-label="`Solo ${label ?? trackId}`"
        :disabled="disabled"
        @click="toggleSolo()"
      >
        S
      </button>
      <button
        type="button"
        :aria-pressed="locked"
        :aria-label="`Lock ${label ?? trackId}`"
        :disabled="disabled"
        @click="toggleLock()"
      >
        L
      </button>
      <span
        :ref="setResizeRef"
        data-timeline-track-resize=""
        aria-hidden="true"
      />
    </slot>
  </div>
  <component :is="as" v-else v-bind="header" :ref="header.ref">
    <slot
      :props="header"
      :track="track"
      :label="label"
      :muted="muted"
      :locked="locked"
      :soloed="soloed"
      :toggle-mute="toggleMute"
      :toggle-lock="toggleLock"
      :toggle-solo="toggleSolo"
      :set-resize-ref="setResizeRef"
    >
      <span>{{ label }}</span>
      <button
        type="button"
        :aria-pressed="muted"
        :aria-label="`Mute ${label ?? trackId}`"
        :disabled="disabled"
        @click="toggleMute()"
      >
        M
      </button>
      <button
        type="button"
        :aria-pressed="soloed"
        :aria-label="`Solo ${label ?? trackId}`"
        :disabled="disabled"
        @click="toggleSolo()"
      >
        S
      </button>
      <button
        type="button"
        :aria-pressed="locked"
        :aria-label="`Lock ${label ?? trackId}`"
        :disabled="disabled"
        @click="toggleLock()"
      >
        L
      </button>
      <span
        :ref="setResizeRef"
        data-timeline-track-resize=""
        aria-hidden="true"
      />
    </slot>
  </component>
</template>
