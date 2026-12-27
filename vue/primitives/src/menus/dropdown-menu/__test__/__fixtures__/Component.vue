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
    <DropdownMenuTrigger :disabled="disabled" class="trigger">
      Options
    </DropdownMenuTrigger>

    <button type="button" class="outside">
      Outside
    </button>

    <DropdownMenuPortal>
      <DropdownMenuContent class="content">
        <DropdownMenuGroup>
          <DropdownMenuLabel class="group-label">
            Account
          </DropdownMenuLabel>
          <DropdownMenuItem @select="e => choose('profile', e)">
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem @select="e => choose('settings', e)">
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem disabled @select="e => choose('billing', e)">
            Billing
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuCheckboxItem v-model:checked="grid" @select="e => { if (keepOpen) e.preventDefault(); }">
          <DropdownMenuItemIndicator class="check-ind">
            ✓
          </DropdownMenuItemIndicator>
          Show grid
        </DropdownMenuCheckboxItem>

        <DropdownMenuRadioGroup v-model="zoom">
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
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />

        <DropdownMenuSub v-model:open="subOpen">
          <DropdownMenuSubTrigger class="sub-trigger">
            Invite
          </DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent class="sub-content">
              <DropdownMenuItem @select="e => choose('invite', e)">
                Email
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>

        <DropdownMenuArrow />
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>

  <output data-open>{{ open }}</output>
  <output data-sub-open>{{ subOpen }}</output>
  <output data-last>{{ last }}</output>
  <output data-grid>{{ grid }}</output>
  <output data-zoom>{{ zoom }}</output>
</template>
