<script setup lang="ts">
import { usePopperArrow } from '../../../popper/composables/usePopperArrow';
import { useHoverCard } from '../../composables/useHoverCard';
import { useHoverCardContent } from '../../composables/useHoverCardContent';
import { useHoverCardTrigger } from '../../composables/useHoverCardTrigger';

const { defaultOpen = false, openDelay = 0, closeDelay = 0 } = defineProps<{ defaultOpen?: boolean; openDelay?: number; closeDelay?: number }>();

const hoverCard = useHoverCard({ defaultOpen, openDelay, closeDelay });
const { rendered, open } = hoverCard;
const { parts: { trigger } } = useHoverCardTrigger({ hoverCard });
const contentApi = useHoverCardContent({ hoverCard, sideOffset: 4 });
const { rendered: contentRendered, parts: { wrapper, content } } = contentApi;
const { path, parts: { wrapper: arrowWrapper, svg } } = usePopperArrow({ content: contentApi.popper });
</script>

<template>
  <p style="padding: 40px">
    <a v-bind="trigger" :ref="trigger.ref" href="#ada">Ada</a>
    <Teleport v-if="rendered" to="body">
      <div v-if="contentRendered" v-bind="wrapper" :ref="wrapper.ref">
        <div v-bind="content" :ref="content.ref" class="content" style="width: 160px; height: 60px">
          Ada Lovelace <a href="#profile">Profile</a>
          <span v-bind="arrowWrapper" :ref="arrowWrapper.ref">
            <svg v-bind="svg" :ref="svg.ref"><path :d="path" /></svg>
          </span>
        </div>
      </div>
    </Teleport>
  </p>
  <button type="button" class="outside" style="margin-top: 200px">
    Outside
  </button>
  <output data-open>{{ open }}</output>
</template>
