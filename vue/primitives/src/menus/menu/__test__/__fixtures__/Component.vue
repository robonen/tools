<script setup lang="ts">
import type { CheckedState } from '../../index';
import type { Direction } from '../../../../utilities/config-provider';
import { ref } from 'vue';
import MenuCheckboxItem from '../../components/MenuCheckboxItem.vue';
import MenuContent from '../../components/MenuContent.vue';
import MenuGroup from '../../components/MenuGroup.vue';
import MenuItem from '../../components/MenuItem.vue';
import MenuItemIndicator from '../../components/MenuItemIndicator.vue';
import MenuLabel from '../../components/MenuLabel.vue';
import MenuPortal from '../../components/MenuPortal.vue';
import MenuRadioGroup from '../../components/MenuRadioGroup.vue';
import MenuRadioItem from '../../components/MenuRadioItem.vue';
import MenuRoot from '../../components/MenuRoot.vue';
import MenuSeparator from '../../components/MenuSeparator.vue';
import MenuSub from '../../components/MenuSub.vue';
import MenuSubContent from '../../components/MenuSubContent.vue';
import MenuSubTrigger from '../../components/MenuSubTrigger.vue';
import { MenuAnchor, MenuArrow, useIsUsingKeyboard } from '../../index';

const {
  defaultOpen = false,
  modal = true,
  loop = false,
  dir = 'ltr',
  disableOutsideScroll,
  keepOpen = false,
} = defineProps<{
  defaultOpen?: boolean;
  modal?: boolean;
  loop?: boolean;
  dir?: Direction;
  disableOutsideScroll?: boolean;
  keepOpen?: boolean;
}>();

const open = ref(defaultOpen);
const subOpen = ref(false);
const last = ref('none');
const grid = ref<CheckedState>(false);
const zoom = ref('100%');
const isUsingKeyboard = useIsUsingKeyboard();

function toggleFromTrigger() {
  open.value = !open.value;
}

function openFromKeyboard(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
    event.preventDefault();
    isUsingKeyboard.value = true;
    open.value = true;
  }
}

function choose(name: string, event: Event) {
  last.value = name;
  if (keepOpen)
    event.preventDefault();
}
</script>

<template>
  <MenuRoot v-model:open="open" :default-open="defaultOpen" :modal="modal" :dir="dir">
    <MenuAnchor
      id="menu-anchor"
      as="button"
      type="button"
      class="trigger"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click="toggleFromTrigger"
      @keydown="openFromKeyboard"
    >
      Actions
    </MenuAnchor>

    <button type="button" class="outside">
      Outside
    </button>

    <MenuPortal>
      <MenuContent
        class="content"
        aria-labelledby="menu-anchor"
        :loop="loop"
        :disable-outside-scroll="disableOutsideScroll"
        @close-auto-focus="(e) => { e.preventDefault(); }"
      >
        <MenuGroup>
          <MenuLabel class="group-label">
            Edit
          </MenuLabel>
          <MenuItem text-value="Cut" @select="e => choose('cut', e)">
            Cut
          </MenuItem>
          <MenuItem text-value="Copy details" @select="e => choose('copy', e)">
            Copy
          </MenuItem>
          <MenuItem disabled @select="e => choose('paste', e)">
            Paste
          </MenuItem>
        </MenuGroup>

        <MenuSeparator />

        <MenuCheckboxItem v-model:checked="grid" @select="e => { if (keepOpen) e.preventDefault(); }">
          <MenuItemIndicator class="check-ind">
            ✓
          </MenuItemIndicator>
          Show grid
        </MenuCheckboxItem>

        <MenuSeparator />

        <MenuRadioGroup v-model="zoom">
          <MenuLabel class="radio-label">
            Zoom
          </MenuLabel>
          <MenuRadioItem value="100%" @select="e => { if (keepOpen) e.preventDefault(); }">
            <MenuItemIndicator class="radio-ind">
              •
            </MenuItemIndicator>
            100%
          </MenuRadioItem>
          <MenuRadioItem value="200%" @select="e => { if (keepOpen) e.preventDefault(); }">
            <MenuItemIndicator class="radio-ind">
              •
            </MenuItemIndicator>
            200%
          </MenuRadioItem>
        </MenuRadioGroup>

        <MenuSeparator />

        <MenuSub v-model:open="subOpen">
          <MenuSubTrigger class="sub-trigger">
            More
          </MenuSubTrigger>
          <MenuPortal>
            <MenuSubContent class="sub-content">
              <MenuItem @select="e => choose('export', e)">
                Export
              </MenuItem>
            </MenuSubContent>
          </MenuPortal>
        </MenuSub>

        <MenuArrow />
      </MenuContent>
    </MenuPortal>
  </MenuRoot>

  <output data-open>{{ open }}</output>
  <output data-sub-open>{{ subOpen }}</output>
  <output data-last>{{ last }}</output>
  <output data-grid>{{ grid }}</output>
  <output data-zoom>{{ zoom }}</output>
</template>
