<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { CommandSelectDetail } from '../../composables/useCommand';
import { ref } from 'vue';
import CommandCancel from '../../components/CommandCancel.vue';
import CommandEmpty from '../../components/CommandEmpty.vue';
import CommandGroup from '../../components/CommandGroup.vue';
import CommandGroupLabel from '../../components/CommandGroupLabel.vue';
import CommandInput from '../../components/CommandInput.vue';
import CommandItem from '../../components/CommandItem.vue';
import CommandItemIndicator from '../../components/CommandItemIndicator.vue';
import CommandList from '../../components/CommandList.vue';
import CommandLoading from '../../components/CommandLoading.vue';
import CommandRoot from '../../components/CommandRoot.vue';
import CommandSeparator from '../../components/CommandSeparator.vue';

const props = withDefaults(defineProps<{
  defaultValue?: string | string[];
  defaultSearchTerm?: string;
  multiple?: boolean;
  loop?: boolean;
  disabled?: boolean;
  shouldFilter?: boolean;
  dir?: Direction;
  name?: string;
  required?: boolean;
  loading?: boolean;
  vetoSelect?: boolean;
}>(), {
  multiple: false,
  loop: false,
  disabled: false,
  shouldFilter: true,
  dir: 'ltr',
  required: false,
  loading: false,
  vetoSelect: false,
});

const selected = ref<string | string[] | undefined>(props.defaultValue);
const query = ref<string>(props.defaultSearchTerm ?? '');
const lastRan = ref('none');

function handleSelect(event: CustomEvent<CommandSelectDetail<string>>) {
  if (props.vetoSelect) {
    event.preventDefault();
    return;
  }
  lastRan.value = event.detail.value;
}
</script>

<template>
  <form aria-label="Launcher" class="cmd-form">
    <CommandRoot
      v-model="selected"
      v-model:search-term="query"
      :default-value="props.defaultValue"
      :default-search-term="props.defaultSearchTerm"
      :multiple="props.multiple"
      :loop="props.loop"
      :disabled="props.disabled"
      :should-filter="props.shouldFilter"
      :dir="props.dir"
      :name="props.name"
      :required="props.required"
      label="Commands"
      class="cmd-root"
    >
      <div class="cmd-header">
        <CommandInput placeholder="Type a command…" class="cmd-input" />
        <CommandCancel class="cmd-cancel">
          Clear
        </CommandCancel>
      </div>

      <CommandList class="cmd-list">
        <CommandLoading v-if="props.loading" :progress="45" label="Fetching commands" class="cmd-loading">
          Loading…
        </CommandLoading>
        <CommandEmpty class="cmd-empty">
          No matching commands.
        </CommandEmpty>

        <CommandGroup value="nav" class="group-nav">
          <CommandGroupLabel class="group-nav-label">
            Navigation
          </CommandGroupLabel>
          <CommandItem
            value="dashboard"
            text-value="Go to Dashboard"
            :keywords="['home', 'overview']"
            class="item-dashboard"
            @select="handleSelect"
          >
            Go to Dashboard
            <CommandItemIndicator class="cmd-ind">
              ✓
            </CommandItemIndicator>
          </CommandItem>
          <CommandItem
            value="settings"
            text-value="Open Settings"
            :keywords="['preferences', 'config']"
            class="item-settings"
            @select="handleSelect"
          >
            Open Settings
            <CommandItemIndicator class="cmd-ind">
              ✓
            </CommandItemIndicator>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator class="cmd-sep" />

        <CommandGroup value="actions" class="group-actions">
          <CommandGroupLabel class="group-actions-label">
            Actions
          </CommandGroupLabel>
          <CommandItem
            value="new-file"
            text-value="Create New File"
            :keywords="['add', 'touch']"
            class="item-new-file"
            @select="handleSelect"
          >
            Create New File
            <CommandItemIndicator class="cmd-ind">
              ✓
            </CommandItemIndicator>
          </CommandItem>
          <CommandItem
            value="archive"
            text-value="Archive Workspace"
            :keywords="['delete']"
            disabled
            class="item-archive"
            @select="handleSelect"
          >
            Archive Workspace
            <CommandItemIndicator class="cmd-ind">
              ✓
            </CommandItemIndicator>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandRoot>
  </form>

  <output data-value>{{ Array.isArray(selected) ? (selected.join(',') || 'empty') : (selected ?? 'none') }}</output>
  <output data-search>{{ query }}</output>
  <output data-ran>{{ lastRan }}</output>
</template>
