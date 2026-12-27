<script setup lang="ts">
import { usePopperArrow } from '../../../popper/composables/usePopperArrow';
import { usePopover } from '../../composables/usePopover';
import { usePopoverAnchor } from '../../composables/usePopoverAnchor';
import { usePopoverContent } from '../../composables/usePopoverContent';

const { defaultOpen = false, modal = false, anchored = false } = defineProps<{ defaultOpen?: boolean; modal?: boolean; anchored?: boolean }>();

const popover = usePopover({ defaultOpen, modal });
const { rendered, open } = popover;
const { trigger, close } = popover.parts;
const anchor = anchored ? usePopoverAnchor({ popover }).parts.anchor : undefined;
const contentApi = usePopoverContent({ popover });
const { rendered: contentRendered, parts: { wrapper, content } } = contentApi;
const { path, parts: { wrapper: arrowWrapper, svg } } = usePopperArrow({ content: contentApi.popper });
</script>

<template>
  <button v-bind="trigger" :ref="trigger.ref">
    Settings
  </button>
  <button type="button" class="outside">
    Outside
  </button>
  <div v-if="anchor" v-bind="anchor" :ref="anchor.ref" class="anchor" style="margin-top: 80px; height: 20px">
    Anchor
  </div>
  <Teleport v-if="rendered" to="body">
    <div v-if="contentRendered" v-bind="wrapper" :ref="wrapper.ref">
      <div v-bind="content" :ref="content.ref" class="content">
        <input aria-label="Name">
        <button v-bind="close">
          Done
        </button>
        <span v-bind="arrowWrapper" :ref="arrowWrapper.ref">
          <svg v-bind="svg" :ref="svg.ref"><path :d="path" /></svg>
        </span>
      </div>
    </div>
  </Teleport>
  <output data-open>{{ open }}</output>
</template>
