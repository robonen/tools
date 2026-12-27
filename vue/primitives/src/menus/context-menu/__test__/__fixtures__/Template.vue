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
    <ContextMenuTrigger v-slot="{ props }" as="template" :disabled="disabled">
      <div
        v-bind="props"
        :ref="props.ref"
        class="trigger mine"
        aria-label="Canvas"
        style="display: inline-flex; width: 160px; height: 90px; align-items: center; justify-content: center"
      >
        Right-click area
      </div>
    </ContextMenuTrigger>

    <button type="button" class="outside">
      Outside
    </button>

    <ContextMenuPortal>
      <ContextMenuContent v-slot="{ props }" as="template" aria-label="Canvas">
        <div v-bind="props" :ref="props.ref" class="content custom-menu">
          <ContextMenuGroup v-slot="{ props: gProps }" as="template">
            <div v-bind="gProps">
              <ContextMenuLabel v-slot="{ props: lProps }" as="template">
                <div v-bind="lProps" :ref="lProps.ref" class="group-label">
                  Edit
                </div>
              </ContextMenuLabel>
              <ContextMenuItem v-slot="{ props: iProps }" as="template" @select="e => choose('cut', e)">
                <div v-bind="iProps" :ref="iProps.ref" class="custom-item">
                  Cut
                </div>
              </ContextMenuItem>
              <ContextMenuItem v-slot="{ props: iProps }" as="template" @select="e => choose('copy', e)">
                <div v-bind="iProps" :ref="iProps.ref">
                  Copy
                </div>
              </ContextMenuItem>
              <ContextMenuItem v-slot="{ props: iProps }" as="template" disabled @select="e => choose('paste', e)">
                <div v-bind="iProps" :ref="iProps.ref">
                  Paste
                </div>
              </ContextMenuItem>
            </div>
          </ContextMenuGroup>

          <ContextMenuSeparator />

          <ContextMenuCheckboxItem v-slot="{ props: cProps }" v-model:checked="grid" as="template" @select="e => { if (keepOpen) e.preventDefault(); }">
            <div v-bind="cProps" :ref="cProps.ref">
              <ContextMenuItemIndicator class="check-ind">
                ✓
              </ContextMenuItemIndicator>
              Show grid
            </div>
          </ContextMenuCheckboxItem>

          <ContextMenuRadioGroup v-slot="{ props: rgProps }" v-model="zoom" as="template">
            <div v-bind="rgProps">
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
            </div>
          </ContextMenuRadioGroup>

          <ContextMenuSeparator />

          <ContextMenuSub v-model:open="subOpen">
            <ContextMenuSubTrigger v-slot="{ props: stProps }" as="template">
              <div v-bind="stProps" :ref="stProps.ref" class="sub-trigger">
                Share
              </div>
            </ContextMenuSubTrigger>
            <ContextMenuPortal>
              <ContextMenuSubContent v-slot="{ props: scProps }" as="template">
                <div v-bind="scProps" :ref="scProps.ref" class="sub-content custom-sub">
                  <ContextMenuItem @select="e => choose('share', e)">
                    Copy link
                  </ContextMenuItem>
                </div>
              </ContextMenuSubContent>
            </ContextMenuPortal>
          </ContextMenuSub>
        </div>
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>

  <output data-open>{{ open }}</output>
  <output data-sub-open>{{ subOpen }}</output>
  <output data-last>{{ last }}</output>
  <output data-grid>{{ grid }}</output>
  <output data-zoom>{{ zoom }}</output>
</template>
