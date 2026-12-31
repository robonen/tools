<script setup lang="ts">
import type { MemberRole, NotificationSettings, WorkspaceMember } from './settingsData';
import { ref } from 'vue';
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
} from '../../../../disclosure/accordion';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '../../../../disclosure/tabs';
import { SwitchRoot, SwitchThumb } from '../../../../forms/switch';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from '../../../../menus/dropdown-menu';
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from '../../../../overlays/alert-dialog';
import {
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from '../../../../selection/select';
import { INITIAL_PLANS, createInitialMembers, createInitialNotifications } from './settingsData';

const activeTab = ref<string>('general');
const workspaceName = ref('Northstar Labs');
const plan = ref('pro');
const apiToken = ref('sk_live_98fa01c4b7');
const saveCount = ref(0);

const members = ref<WorkspaceMember[]>(createInitialMembers());
const pendingRemoval = ref<WorkspaceMember | null>(null);
const confirmOpen = ref(false);

const openAccordion = ref<string | undefined>('security');
const notifications = ref<NotificationSettings>(createInitialNotifications());

function setRole(id: string, role: MemberRole) {
  members.value = members.value.map(m => (m.id === id ? { ...m, role } : m));
}

function askRemove(member: WorkspaceMember) {
  pendingRemoval.value = member;
  confirmOpen.value = true;
}

function confirmRemove() {
  if (!pendingRemoval.value)
    return;
  const targetId = pendingRemoval.value.id;
  members.value = members.value.filter(m => m.id !== targetId);
  pendingRemoval.value = null;
  confirmOpen.value = false;
}

function saveSettings() {
  saveCount.value += 1;
}
</script>

<template>
  <div class="settings-screen" data-settings-root>
    <TabsRoot v-model="activeTab">
      <TabsList aria-label="Workspace settings">
        <TabsTrigger value="general">General</TabsTrigger>
        <TabsTrigger value="team">Team</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
      </TabsList>

      <TabsContent value="general">
        <form @submit.prevent="saveSettings">
          <label>
            Workspace name
            <input v-model="workspaceName" type="text">
          </label>

          <SelectRoot v-model="plan" :items="[...INITIAL_PLANS]">
            <SelectTrigger aria-label="Billing plan">
              <SelectValue placeholder="Choose plan" />
            </SelectTrigger>
            <SelectPortal>
              <SelectContent>
                <SelectViewport>
                  <SelectItem v-for="item in INITIAL_PLANS" :key="item.value" :value="item.value">
                    <SelectItemText>{{ item.label }}</SelectItemText>
                  </SelectItem>
                </SelectViewport>
              </SelectContent>
            </SelectPortal>
          </SelectRoot>

          <label data-agent-secret>
            Webhook signing secret
            <input v-model="apiToken" type="password">
          </label>

          <button type="submit">Save changes</button>
        </form>
      </TabsContent>

      <TabsContent value="team">
        <ul aria-label="Workspace members">
          <li v-for="member in members" :key="member.id" :data-member="member.id">
            <span>{{ member.name }}</span>
            <span data-member-role>{{ member.role }}</span>

            <DropdownMenuRoot>
              <DropdownMenuTrigger aria-label="Member actions">Actions</DropdownMenuTrigger>
              <DropdownMenuPortal>
                <DropdownMenuContent>
                  <DropdownMenuItem @select="setRole(member.id, 'Admin')">Make admin</DropdownMenuItem>
                  <DropdownMenuItem @select="setRole(member.id, 'Viewer')">Make viewer</DropdownMenuItem>
                  <DropdownMenuItem @select="askRemove(member)">Remove member</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenuPortal>
            </DropdownMenuRoot>
          </li>
        </ul>
      </TabsContent>

      <TabsContent value="notifications">
        <AccordionRoot v-model="openAccordion" type="single" collapsible>
          <AccordionItem value="security">
            <AccordionHeader>
              <AccordionTrigger>Security</AccordionTrigger>
            </AccordionHeader>
            <AccordionContent>
              <div>
                <label for="sw-sec-alerts">Critical security alerts</label>
                <SwitchRoot id="sw-sec-alerts" v-model="notifications.securityAlerts">
                  <SwitchThumb />
                </SwitchRoot>
              </div>
              <div>
                <label for="sw-sec-login">Unusual sign-in locations</label>
                <SwitchRoot id="sw-sec-login" v-model="notifications.loginAnomalies">
                  <SwitchThumb />
                </SwitchRoot>
              </div>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="product">
            <AccordionHeader>
              <AccordionTrigger>Product</AccordionTrigger>
            </AccordionHeader>
            <AccordionContent>
              <div>
                <label for="sw-prod-deploy">Deployment summaries</label>
                <SwitchRoot id="sw-prod-deploy" v-model="notifications.deploySummaries">
                  <SwitchThumb />
                </SwitchRoot>
              </div>
              <div>
                <label for="sw-prod-inc">Incident status changes</label>
                <SwitchRoot id="sw-prod-inc" v-model="notifications.incidentUpdates">
                  <SwitchThumb />
                </SwitchRoot>
              </div>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="marketing">
            <AccordionHeader>
              <AccordionTrigger>Marketing</AccordionTrigger>
            </AccordionHeader>
            <AccordionContent>
              <div>
                <label for="sw-mkt-digest">Monthly product digest</label>
                <SwitchRoot id="sw-mkt-digest" v-model="notifications.productDigest">
                  <SwitchThumb />
                </SwitchRoot>
              </div>
              <div>
                <label for="sw-mkt-partner">Partner announcements</label>
                <SwitchRoot id="sw-mkt-partner" v-model="notifications.partnerOffers">
                  <SwitchThumb />
                </SwitchRoot>
              </div>
            </AccordionContent>
          </AccordionItem>
        </AccordionRoot>
      </TabsContent>
    </TabsRoot>

    <AlertDialogRoot v-model:open="confirmOpen">
      <AlertDialogPortal>
        <AlertDialogContent>
          <AlertDialogTitle>Remove {{ pendingRemoval?.name ?? 'member' }}?</AlertDialogTitle>
          <AlertDialogDescription>
            They will immediately lose access to projects and deploy keys.
          </AlertDialogDescription>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            :data-agent-confirm="`Remove ${pendingRemoval?.name ?? 'member'} from the workspace`"
            @click="confirmRemove"
          >
            Confirm removal
          </AlertDialogAction>
        </AlertDialogContent>
      </AlertDialogPortal>
    </AlertDialogRoot>

    <output data-out-name>{{ workspaceName }}</output>
    <output data-out-plan>{{ plan }}</output>
    <output data-out-saves>{{ saveCount }}</output>
    <output data-out-members>{{ members.length }}</output>
    <output data-out-digest>{{ notifications.productDigest }}</output>
  </div>
</template>
