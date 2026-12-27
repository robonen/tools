<script setup lang="ts">
import { usePopperArrow } from '../../../popper/composables/usePopperArrow';
import { useTooltip } from '../../composables/useTooltip';
import { useTooltipContent } from '../../composables/useTooltipContent';
import { useTooltipProvider } from '../../composables/useTooltipProvider';
import { useTooltipTrigger } from '../../composables/useTooltipTrigger';

const { defaultOpen = false, delayDuration = 0, disableHoverableContent = false } = defineProps<{ defaultOpen?: boolean; delayDuration?: number; disableHoverableContent?: boolean }>();

const provider = useTooltipProvider({ delayDuration, skipDelayDuration: 0, disableHoverableContent });
const tooltip = useTooltip({ provider, defaultOpen });
const { rendered, open } = tooltip;
const { parts: { trigger } } = useTooltipTrigger({ tooltip });
const contentApi = useTooltipContent({ tooltip, sideOffset: 4 });
const { rendered: contentRendered, labelText, parts: { wrapper, content, label } } = contentApi;
const { path, parts: { wrapper: arrowWrapper, svg } } = usePopperArrow({ content: contentApi.popper });
</script>

<template>
  <div>
    <p style="padding: 80px 40px 40px">
      <button v-bind="trigger" :ref="trigger.ref">
        Save
      </button>
      <Teleport v-if="rendered" to="body">
        <div v-if="contentRendered" v-bind="wrapper" :ref="wrapper.ref">
          <div v-bind="content" :ref="content.ref" class="content" style="width: 120px; height: 24px">
            Save the file
            <span v-bind="arrowWrapper" :ref="arrowWrapper.ref">
              <svg v-bind="svg" :ref="svg.ref"><path :d="path" /></svg>
            </span>
            <span v-bind="label" :ref="label.ref">{{ labelText }}</span>
          </div>
        </div>
      </Teleport>
      <button type="button" class="other">
        Other
      </button>
    </p>
    <button type="button" class="outside" style="margin-top: 200px">
      Outside
    </button>
    <output data-open>{{ open }}</output>
  </div>
</template>
