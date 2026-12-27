<script setup lang="ts">
import type {
  TimelineClipChange,
  TimelineClipData,
  TimelineDirection,
  TimelineMarkerData,
  TimelineTrackData,
} from '../../index';
import { shallowRef, watch } from 'vue';
import {
  TimelineClip,
  TimelineClipHandle,
  TimelineMarker,
  TimelinePlayhead,
  TimelineRoot,
  TimelineRuler,
  TimelineSelection,
  TimelineTrack,
  TimelineTrackHeader,
  TimelineTracks,
} from '../../index';

const props = withDefaults(defineProps<{
  defaultTracks?: TimelineTrackData[];
  defaultClips?: TimelineClipData[];
  defaultMarkers?: TimelineMarkerData[];
  defaultCurrentTime?: number;
  defaultPxPerSecond?: number;
  duration?: number;
  fps?: number;
  disabled?: boolean;
  dir?: TimelineDirection;
}>(), {
  defaultTracks: () => [
    { id: 't1', label: 'Video' },
    { id: 't2', label: 'Audio' },
  ],
  defaultClips: () => [
    { id: 'c1', trackId: 't1', start: 1, duration: 2, label: 'Clip 1' },
    { id: 'c2', trackId: 't2', start: 4, duration: 3, label: 'Clip 2' },
  ],
  defaultMarkers: () => [
    { id: 'm1', time: 2, label: 'Cue' },
  ],
  defaultCurrentTime: 2,
  defaultPxPerSecond: 100,
  duration: 10,
  fps: 30,
  disabled: false,
  dir: 'ltr',
});

const tracks = shallowRef<TimelineTrackData[]>(props.defaultTracks.map(t => ({ ...t })));
const clips = shallowRef<TimelineClipData[]>(props.defaultClips.map(c => ({ ...c })));
const markers = shallowRef<TimelineMarkerData[]>(props.defaultMarkers.map(m => ({ ...m })));
const lastChange = shallowRef('');

watch(() => props.defaultClips, (next) => {
  clips.value = next.map(c => ({ ...c }));
});

function onClipsChange(changes: TimelineClipChange[]) {
  lastChange.value = changes.map(ch => `${ch.type}:${'id' in ch ? ch.id : ch.ids.join(',')}`).join('|');
}
</script>

<template>
  <TimelineRoot
    v-slot="{ props: rootProps }"
    v-model:tracks="tracks"
    v-model:clips="clips"
    v-model:markers="markers"
    as="template"
    :default-current-time="defaultCurrentTime"
    :default-px-per-second="defaultPxPerSecond"
    :duration="duration"
    :fps="fps"
    :disabled="disabled"
    :dir="dir"
    @clips-change="onClipsChange"
  >
    <div
      class="mine-tl-root"
      v-bind="rootProps"
      :ref="rootProps.ref"
      aria-label="Sequence timeline"
      style="display: block; width: 600px;"
    >
      <TimelineRuler v-slot="{ props: rulerProps, ticks }" as="template">
        <div
          class="mine-tl-ruler"
          v-bind="rulerProps"
          :ref="rulerProps.ref"
          style="position: relative; width: 600px; height: 24px;"
        >
          <span
            v-for="(t, i) in ticks"
            :key="`${t.value}-${i}`"
            data-ruler-tick=""
            :style="{ position: 'absolute', left: `${t.px}px` }"
          >{{ t.major ? t.label : '' }}</span>
        </div>
      </TimelineRuler>
      <TimelineTracks v-slot="{ props: tracksProps }" as="template">
        <div
          class="mine-tl-tracks"
          v-bind="tracksProps"
          :ref="tracksProps.ref"
          style="position: relative; display: block; width: 600px; height: 128px;"
        >
          <TimelineTrack
            v-for="tr in tracks"
            :key="tr.id"
            v-slot="{ props: trackProps }"
            as="template"
            :track-id="tr.id"
          >
            <div
              class="mine-tl-track"
              v-bind="trackProps"
              :ref="trackProps.ref"
              style="position: relative; display: block;"
            >
              <TimelineTrackHeader
                v-slot="{ props: headerProps, label, muted, locked, soloed, toggleMute, toggleLock, toggleSolo, setResizeRef }"
                as="template"
              >
                <div class="mine-tl-header" v-bind="headerProps" :ref="headerProps.ref">
                  <span>{{ label }}</span>
                  <button
                    type="button"
                    :aria-pressed="muted"
                    :aria-label="`Mute ${label ?? tr.id}`"
                    :disabled="disabled"
                    @click="toggleMute()"
                  >
                    M
                  </button>
                  <button
                    type="button"
                    :aria-pressed="soloed"
                    :aria-label="`Solo ${label ?? tr.id}`"
                    :disabled="disabled"
                    @click="toggleSolo()"
                  >
                    S
                  </button>
                  <button
                    type="button"
                    :aria-pressed="locked"
                    :aria-label="`Lock ${label ?? tr.id}`"
                    :disabled="disabled"
                    @click="toggleLock()"
                  >
                    L
                  </button>
                  <span :ref="setResizeRef" data-timeline-track-resize="" aria-hidden="true" />
                </div>
              </TimelineTrackHeader>
              <template v-for="c in clips" :key="c.id">
                <TimelineClip
                  v-if="c.trackId === tr.id"
                  v-slot="{ props: clipProps }"
                  as="template"
                  :clip-id="c.id"
                >
                  <div
                    class="mine-tl-clip"
                    v-bind="clipProps"
                    :ref="clipProps.ref"
                    style="top: 4px; bottom: 4px;"
                  >
                    <span>{{ c.label }}</span>
                    <TimelineClipHandle v-slot="{ props: shProps }" as="template" side="start">
                      <span
                        class="mine-tl-handle"
                        v-bind="shProps"
                        :ref="shProps.ref"
                        style="position: absolute; left: 0; top: 0; width: 8px; height: 100%;"
                      />
                    </TimelineClipHandle>
                    <TimelineClipHandle v-slot="{ props: ehProps }" as="template" side="end">
                      <span
                        class="mine-tl-handle"
                        v-bind="ehProps"
                        :ref="ehProps.ref"
                        style="position: absolute; right: 0; top: 0; width: 8px; height: 100%;"
                      />
                    </TimelineClipHandle>
                  </div>
                </TimelineClip>
              </template>
            </div>
          </TimelineTrack>
          <TimelineMarker
            v-for="m in markers"
            :key="m.id"
            v-slot="{ props: markerProps }"
            as="template"
            :marker-id="m.id"
          >
            <button class="mine-tl-marker" v-bind="markerProps" :ref="markerProps.ref">
              {{ m.label }}
            </button>
          </TimelineMarker>
          <TimelinePlayhead v-slot="{ props: phProps }" as="template">
            <div
              class="mine-tl-playhead"
              v-bind="phProps"
              :ref="phProps.ref"
              style="width: 4px; height: 100%;"
            />
          </TimelinePlayhead>
          <TimelineSelection v-slot="{ props: selProps }" as="template">
            <div class="mine-tl-selection" v-bind="selProps" :ref="selProps.ref" />
          </TimelineSelection>
        </div>
      </TimelineTracks>
      <span data-last-change style="display: none;">{{ lastChange }}</span>
    </div>
  </TimelineRoot>
</template>
