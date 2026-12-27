<script setup lang="ts">
import type { CheckedState } from '../../../menu';
import type { Direction } from '../../../../utilities/config-provider';
import { ref } from 'vue';
import ContextMenuContent from '../../components/ContextMenuContent.vue';
import ContextMenuRoot from '../../components/ContextMenuRoot.vue';
import ContextMenuSubContent from '../../components/ContextMenuSubContent.vue';
import ContextMenuTrigger from '../../components/ContextMenuTrigger.vue';
import {
  ContextMenuCheckboxItem,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuItemIndicator,
  ContextMenuLabel,
  ContextMenuPortal,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubTrigger,
} from '../../index';

const {
  defaultOpen = false,
  modal = true,
  disabled = false,
  dir = 'ltr',
  pressOpenDelay = 700,
  keepOpen = false,
} = defineProps<{
  defaultOpen?: boolean;
  modal?: boolean;
  disabled?: boolean;
  dir?: Direction;
  pressOpenDelay?: number;
  keepOpen?: boolean;
}>();

const open = ref(defaultOpen);
const subOpen = ref(false);
const last = ref('none');
const grid = ref<CheckedState>(false);
const zoom = ref('100%');

function choose(name: string, event: Event) {
  last.value = name;
  if (keepOpen)
    event.preventDefault();
}
</script>

<template>
  <ContextMenuRoot
    v-model:open="open"
    :default-open="defaultOpen"
    :modal="modal"
    :dir="dir"
    :press-open-delay="pressOpenDelay"
  >
    <ContextMenuTrigger
      as="div"
      :disabled="disabled"
      class="trigger"
      aria-label="Canvas"
      style="display: inline-flex; width: 160px; height: 90px; align-items: center; justify-content: center"
    >
      Right-click area
    </ContextMenuTrigger>

    <button type="button" class="outside">
      Outside
    </button>

    <ContextMenuPortal>
      <ContextMenuContent class="content" aria-label="Canvas">
        <ContextMenuGroup>
          <ContextMenuLabel class="group-label">
            Edit
          </ContextMenuLabel>
          <ContextMenuItem @select="e => choose('cut', e)">
            Cut
          </ContextMenuItem>
          <ContextMenuItem @select="e => choose('copy', e)">
            Copy
          </ContextMenuItem>
          <ContextMenuItem disabled @select="e => choose('paste', e)">
            Paste
          </ContextMenuItem>
        </ContextMenuGroup>

        <ContextMenuSeparator />

        <ContextMenuCheckboxItem v-model:checked="grid" @select="e => { if (keepOpen) e.preventDefault(); }">
          <ContextMenuItemIndicator class="check-ind">
            ✓
          </ContextMenuItemIndicator>
          Show grid
        </ContextMenuCheckboxItem>

        <ContextMenuRadioGroup v-model="zoom">
          <ContextMenuLabel class="radio-label">
            Zoom
          </ContextMenuLabel>
          <ContextMenuRadioItem value="100%" @select="e => { if (keepOpen) e.preventDefault(); }">
            <ContextMenuItemIndicator class="radio-ind">
              •
            </ContextMenuItemIndicator>
            100%
          </ContextMenuRadioItem>
          <ContextMenuRadioItem value="200%" @select="e => { if (keepOpen) e.preventDefault(); }">
            <ContextMenuItemIndicator class="radio-ind">
              •
            </ContextMenuItemIndicator>
            200%
          </ContextMenuRadioItem>
        </ContextMenuRadioGroup>

        <ContextMenuSeparator />

        <ContextMenuSub v-model:open="subOpen">
          <ContextMenuSubTrigger class="sub-trigger">
            Share
          </ContextMenuSubTrigger>
          <ContextMenuPortal>
            <ContextMenuSubContent class="sub-content">
              <ContextMenuItem @select="e => choose('share', e)">
                Copy link
              </ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuPortal>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>

  <output data-open>{{ open }}</output>
  <output data-sub-open>{{ subOpen }}</output>
  <output data-last>{{ last }}</output>
  <output data-grid>{{ grid }}</output>
  <output data-zoom>{{ zoom }}</output>
</template>
