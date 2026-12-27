<script setup lang="ts">
import { shallowRef } from 'vue';
import {
  TimelineClip,
  TimelinePlayhead,
  TimelineRoot,
  TimelineTrack,
  TimelineTracks,
} from '../../index';

const time = shallowRef(1);
function flip() {
  time.value = time.value === 1 ? 4 : 1;
}
</script>

<template>
  <div>
    <button type="button" data-flip @click="flip">
      Flip
    </button>
    <TimelineRoot
      v-for="i in 12"
      :key="i"
      :current-time="time"
      :default-tracks="[{ id: 't1', label: 'Video' }]"
      :default-clips="[{ id: 'c1', trackId: 't1', start: 1, duration: 2, label: 'Clip 1' }]"
      :duration="10"
      style="display: block; width: 300px;"
    >
      <TimelineTracks style="position: relative; width: 300px; height: 48px;">
        <TimelineTrack track-id="t1">
          <TimelineClip clip-id="c1">
            Clip 1
          </TimelineClip>
        </TimelineTrack>
        <TimelinePlayhead />
      </TimelineTracks>
    </TimelineRoot>
  </div>
</template>
