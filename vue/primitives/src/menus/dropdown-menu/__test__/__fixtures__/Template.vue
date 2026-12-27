<script setup lang="ts">
import type { CheckedState } from '../../../menu';
import type { Direction } from '../../../../utilities/config-provider';
import { ref } from 'vue';
import DropdownMenuContent from '../../components/DropdownMenuContent.vue';
import DropdownMenuRoot from '../../components/DropdownMenuRoot.vue';
import DropdownMenuSubContent from '../../components/DropdownMenuSubContent.vue';
import DropdownMenuTrigger from '../../components/DropdownMenuTrigger.vue';
import {
  DropdownMenuArrow,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
} from '../../index';

const {
  defaultOpen = false,
  modal = true,
  disabled = false,
  dir = 'ltr',
  keepOpen = false,
} = defineProps<{
  defaultOpen?: boolean;
  modal?: boolean;
  disabled?: boolean;
  dir?: Direction;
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
  <DropdownMenuRoot v-model:open="open" :default-open="defaultOpen" :modal="modal" :dir="dir">
    <DropdownMenuTrigger v-slot="{ props }" as="template" :disabled="disabled">
      <button v-bind="props" :ref="props.ref" class="trigger mine">
        Options
      </button>
    </DropdownMenuTrigger>

    <button type="button" class="outside">
      Outside
    </button>

    <DropdownMenuPortal>
      <DropdownMenuContent v-slot="{ props }" as="template">
        <div v-bind="props" :ref="props.ref" class="content custom-menu">
          <DropdownMenuGroup v-slot="{ props: gProps }" as="template">
            <div v-bind="gProps">
              <DropdownMenuLabel v-slot="{ props: lProps }" as="template">
                <div v-bind="lProps" :ref="lProps.ref" class="group-label">
                  Account
                </div>
              </DropdownMenuLabel>
              <DropdownMenuItem v-slot="{ props: iProps }" as="template" @select="e => choose('profile', e)">
                <div v-bind="iProps" :ref="iProps.ref" class="custom-item">
                  Profile
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem v-slot="{ props: iProps }" as="template" @select="e => choose('settings', e)">
                <div v-bind="iProps" :ref="iProps.ref">
                  Settings
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem v-slot="{ props: iProps }" as="template" disabled @select="e => choose('billing', e)">
                <div v-bind="iProps" :ref="iProps.ref">
                  Billing
                </div>
              </DropdownMenuItem>
            </div>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuCheckboxItem v-slot="{ props: cProps }" v-model:checked="grid" as="template" @select="e => { if (keepOpen) e.preventDefault(); }">
            <div v-bind="cProps" :ref="cProps.ref">
              <DropdownMenuItemIndicator class="check-ind">
                ✓
              </DropdownMenuItemIndicator>
              Show grid
            </div>
          </DropdownMenuCheckboxItem>

          <DropdownMenuRadioGroup v-slot="{ props: rgProps }" v-model="zoom" as="template">
            <div v-bind="rgProps">
              <DropdownMenuLabel class="radio-label">
                Zoom
              </DropdownMenuLabel>
              <DropdownMenuRadioItem value="100%" @select="e => { if (keepOpen) e.preventDefault(); }">
                <DropdownMenuItemIndicator class="radio-ind">
                  •
                </DropdownMenuItemIndicator>
                100%
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="200%" @select="e => { if (keepOpen) e.preventDefault(); }">
                <DropdownMenuItemIndicator class="radio-ind">
                  •
                </DropdownMenuItemIndicator>
                200%
              </DropdownMenuRadioItem>
            </div>
          </DropdownMenuRadioGroup>

          <DropdownMenuSeparator />

          <DropdownMenuSub v-model:open="subOpen">
            <DropdownMenuSubTrigger v-slot="{ props: stProps }" as="template">
              <div v-bind="stProps" :ref="stProps.ref" class="sub-trigger">
                Invite
              </div>
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent v-slot="{ props: scProps }" as="template">
                <div v-bind="scProps" :ref="scProps.ref" class="sub-content custom-sub">
                  <DropdownMenuItem @select="e => choose('invite', e)">
                    Email
                  </DropdownMenuItem>
                </div>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          <DropdownMenuArrow />
        </div>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>

  <output data-open>{{ open }}</output>
  <output data-sub-open>{{ subOpen }}</output>
  <output data-last>{{ last }}</output>
  <output data-grid>{{ grid }}</output>
  <output data-zoom>{{ zoom }}</output>
</template>
