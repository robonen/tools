<script setup lang="ts">
import type { MemberRole, WorkspaceMember } from '../settingsData';
import { useDropdownMenu } from '../../../../../menus/dropdown-menu/composables/useDropdownMenu';
import { useDropdownMenuContent } from '../../../../../menus/dropdown-menu/composables/useDropdownMenuContent';
import { useDropdownMenuTrigger } from '../../../../../menus/dropdown-menu/composables/useDropdownMenuTrigger';
import { useMenuItem } from '../../../../../menus/menu';

const props = defineProps<{
  member: WorkspaceMember;
}>();

const emit = defineEmits<{
  role: [id: string, role: MemberRole];
  remove: [member: WorkspaceMember];
}>();

const dropdown = useDropdownMenu();
const { rendered } = dropdown;
const { parts: { trigger } } = useDropdownMenuTrigger({ menu: dropdown });
const contentApi = useDropdownMenuContent({ menu: dropdown });
const { rendered: contentRendered, parts: { wrapper, content } } = contentApi;

const { parts: { item: adminItem } } = useMenuItem({
  content: contentApi,
  onSelect: () => emit('role', props.member.id, 'Admin'),
});
const { parts: { item: viewerItem } } = useMenuItem({
  content: contentApi,
  onSelect: () => emit('role', props.member.id, 'Viewer'),
});
const { parts: { item: removeItem } } = useMenuItem({
  content: contentApi,
  onSelect: () => emit('remove', props.member),
});
</script>

<template>
  <li :data-member="props.member.id">
    <span>{{ props.member.name }}</span>
    <span data-member-role>{{ props.member.role }}</span>

    <button v-bind="trigger" :ref="trigger.ref" aria-label="Member actions">
      Actions
    </button>

    <Teleport v-if="rendered" to="body">
      <div v-if="contentRendered" v-bind="wrapper" :ref="wrapper.ref">
        <div v-bind="content" :ref="content.ref">
          <div v-bind="adminItem" :ref="adminItem.ref">Make admin</div>
          <div v-bind="viewerItem" :ref="viewerItem.ref">Make viewer</div>
          <div v-bind="removeItem" :ref="removeItem.ref">Remove member</div>
        </div>
      </div>
    </Teleport>
  </li>
</template>
