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
      v-slot="{ props: rootProps }"
      v-model="selected"
      v-model:search-term="query"
      as="template"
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
    >
      <div v-bind="rootProps" :ref="rootProps.ref" class="cmd-root custom-root">
        <div class="cmd-header">
          <CommandInput v-slot="{ props: inputProps }" as="template">
            <input v-bind="inputProps" :ref="inputProps.ref" placeholder="Type a command…" class="cmd-input custom-input">
          </CommandInput>
          <CommandCancel v-slot="{ props: cancelProps }" as="template">
            <button v-bind="cancelProps" :ref="cancelProps.ref" class="cmd-cancel custom-cancel">
              Clear
            </button>
          </CommandCancel>
        </div>

        <CommandList v-slot="{ props: listProps }" as="template">
          <div v-bind="listProps" :ref="listProps.ref" class="cmd-list custom-list">
            <CommandLoading
              v-if="props.loading"
              v-slot="{ props: loadingProps }"
              as="template"
              :progress="45"
              label="Fetching commands"
            >
              <div v-bind="loadingProps" class="cmd-loading custom-loading">
                Loading…
              </div>
            </CommandLoading>
            <CommandEmpty v-slot="{ props: emptyProps }" as="template">
              <div v-bind="emptyProps" class="cmd-empty custom-empty">
                No matching commands.
              </div>
            </CommandEmpty>

            <CommandGroup v-slot="{ props: navGroupProps }" as="template" value="nav">
              <div v-bind="navGroupProps" class="group-nav custom-group">
                <CommandGroupLabel v-slot="{ props: navLabelProps }" as="template">
                  <div v-bind="navLabelProps" class="group-nav-label custom-group-label">
                    Navigation
                  </div>
                </CommandGroupLabel>
                <CommandItem
                  v-slot="{ props: dashProps }"
                  as="template"
                  value="dashboard"
                  text-value="Go to Dashboard"
                  :keywords="['home', 'overview']"
                  @select="handleSelect"
                >
                  <div v-bind="dashProps" :ref="dashProps.ref" class="item-dashboard custom-item">
                    Go to Dashboard
                    <CommandItemIndicator v-slot="{ props: indProps }" as="template">
                      <span v-bind="indProps" class="cmd-ind custom-ind">✓</span>
                    </CommandItemIndicator>
                  </div>
                </CommandItem>
                <CommandItem
                  v-slot="{ props: setProps }"
                  as="template"
                  value="settings"
                  text-value="Open Settings"
                  :keywords="['preferences', 'config']"
                  @select="handleSelect"
                >
                  <div v-bind="setProps" :ref="setProps.ref" class="item-settings custom-item">
                    Open Settings
                    <CommandItemIndicator v-slot="{ props: indProps }" as="template">
                      <span v-bind="indProps" class="cmd-ind custom-ind">✓</span>
                    </CommandItemIndicator>
                  </div>
                </CommandItem>
              </div>
            </CommandGroup>

            <CommandSeparator v-slot="{ props: sepProps }" as="template">
              <div v-bind="sepProps" class="cmd-sep custom-sep" />
            </CommandSeparator>

            <CommandGroup v-slot="{ props: actGroupProps }" as="template" value="actions">
              <div v-bind="actGroupProps" class="group-actions custom-group">
                <CommandGroupLabel v-slot="{ props: actLabelProps }" as="template">
                  <div v-bind="actLabelProps" class="group-actions-label custom-group-label">
                    Actions
                  </div>
                </CommandGroupLabel>
                <CommandItem
                  v-slot="{ props: nfProps }"
                  as="template"
                  value="new-file"
                  text-value="Create New File"
                  :keywords="['add', 'touch']"
                  @select="handleSelect"
                >
                  <div v-bind="nfProps" :ref="nfProps.ref" class="item-new-file custom-item">
                    Create New File
                    <CommandItemIndicator v-slot="{ props: indProps }" as="template">
                      <span v-bind="indProps" class="cmd-ind custom-ind">✓</span>
                    </CommandItemIndicator>
                  </div>
                </CommandItem>
                <CommandItem
                  v-slot="{ props: archProps }"
                  as="template"
                  value="archive"
                  text-value="Archive Workspace"
                  :keywords="['delete']"
                  disabled
                  @select="handleSelect"
                >
                  <div v-bind="archProps" :ref="archProps.ref" class="item-archive custom-item">
                    Archive Workspace
                    <CommandItemIndicator v-slot="{ props: indProps }" as="template">
                      <span v-bind="indProps" class="cmd-ind custom-ind">✓</span>
                    </CommandItemIndicator>
                  </div>
                </CommandItem>
              </div>
            </CommandGroup>
          </div>
        </CommandList>
      </div>
    </CommandRoot>
  </form>

  <output data-value>{{ Array.isArray(selected) ? (selected.join(',') || 'empty') : (selected ?? 'none') }}</output>
  <output data-search>{{ query }}</output>
  <output data-ran>{{ lastRan }}</output>
</template>
