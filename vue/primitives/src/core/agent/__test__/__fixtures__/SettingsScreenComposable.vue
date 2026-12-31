<script setup lang="ts">
import type { MemberRole, NotificationSettings, WorkspaceMember } from './settingsData';
import { ref } from 'vue';
import { useAccordion } from '../../../../disclosure/accordion/composables/useAccordion';
import { useAccordionItem } from '../../../../disclosure/accordion/composables/useAccordionItem';
import { useTabs } from '../../../../disclosure/tabs/composables/useTabs';
import { useTabsContent } from '../../../../disclosure/tabs/composables/useTabsContent';
import { useTabsTrigger } from '../../../../disclosure/tabs/composables/useTabsTrigger';
import { useAlertDialog } from '../../../../overlays/alert-dialog/composables/useAlertDialog';
import { useAlertDialogContent } from '../../../../overlays/alert-dialog/composables/useAlertDialogContent';
import { useSelect } from '../../../../selection/select/composables/useSelect';
import { useSelectContent, useSelectViewport } from '../../../../selection/select/composables/useSelectContent';
import { useSelectItem, useSelectItemText } from '../../../../selection/select/composables/useSelectItem';
import { useSelectTrigger, useSelectValue } from '../../../../selection/select/composables/useSelectTrigger';
import MemberRowComposable from './parts/MemberRowComposable.vue';
import SwitchRowComposable from './parts/SwitchRowComposable.vue';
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

// ── Tabs (headless composables only) ────────────────────────────────────────
const tabs = useTabs({ modelValue: activeTab });
const { root: tabsRootPart, list: tabsListPart } = tabs.parts;
const { parts: { trigger: tabGeneralPart } } = useTabsTrigger({ tabs, value: 'general' });
const { parts: { trigger: tabTeamPart } } = useTabsTrigger({ tabs, value: 'team' });
const { parts: { trigger: tabNotificationsPart } } = useTabsTrigger({ tabs, value: 'notifications' });
const { rendered: generalRendered, parts: { content: generalPanelPart } } = useTabsContent({ tabs, value: 'general' });
const { rendered: teamRendered, parts: { content: teamPanelPart } } = useTabsContent({ tabs, value: 'team' });
const { rendered: notificationsRendered, parts: { content: notificationsPanelPart } } = useTabsContent({ tabs, value: 'notifications' });

// ── Billing plan Select (headless composables only) ─────────────────────────
const planSelect = useSelect<string>({
  modelValue: () => plan.value,
  items: [...INITIAL_PLANS],
  onChange: (val) => {
    if (typeof val === 'string')
      plan.value = val;
  },
});
const { rendered: planPortalRendered } = planSelect;
const { parts: { trigger: planTriggerPart } } = useSelectTrigger({ select: planSelect });
const { displayText: planDisplayText, parts: { value: planValuePart } } = useSelectValue({ select: planSelect, placeholder: 'Choose plan' });
const planContentApi = useSelectContent({ select: planSelect });
const { rendered: planContentRendered, parts: { wrapper: planWrapPart, content: planContentPart } } = planContentApi;
const { parts: { viewport: planViewportPart } } = useSelectViewport({ content: planContentApi });

const planStarter = useSelectItem({ select: planSelect, content: planContentApi, value: 'starter' });
const { parts: { item: planStarterPart } } = planStarter;
const { parts: { text: planStarterTxtPart } } = useSelectItemText({ item: planStarter });

const planPro = useSelectItem({ select: planSelect, content: planContentApi, value: 'pro' });
const { parts: { item: planProPart } } = planPro;
const { parts: { text: planProTxtPart } } = useSelectItemText({ item: planPro });

const planEnt = useSelectItem({ select: planSelect, content: planContentApi, value: 'enterprise' });
const { parts: { item: planEntPart } } = planEnt;
const { parts: { text: planEntTxtPart } } = useSelectItemText({ item: planEnt });

// ── Notifications Accordion (headless composables only) ─────────────────────
const accordion = useAccordion({
  modelValue: openAccordion,
  type: 'single',
  collapsible: true,
});
const { root: accRootPart } = accordion.parts;

const accSecurity = useAccordionItem({ accordion, value: 'security' });
const { rendered: secRendered, parts: { item: secItemPart, header: secHeaderPart, trigger: secTriggerPart, content: secContentPart } } = accSecurity;

const accProduct = useAccordionItem({ accordion, value: 'product' });
const { rendered: prodRendered, parts: { item: prodItemPart, header: prodHeaderPart, trigger: prodTriggerPart, content: prodContentPart } } = accProduct;

const accMarketing = useAccordionItem({ accordion, value: 'marketing' });
const { rendered: mktRendered, parts: { item: mktItemPart, header: mktHeaderPart, trigger: mktTriggerPart, content: mktContentPart } } = accMarketing;

// ── Confirmation AlertDialog (headless composables only) ────────────────────
const alertDialog = useAlertDialog({
  open: () => confirmOpen.value,
  onChange: (next) => {
    confirmOpen.value = next;
  },
});
const { rendered: alertPortalRendered } = alertDialog;
const { title: alertTitlePart, description: alertDescPart, cancel: alertCancelPart, action: alertActionPart } = alertDialog.parts;
const { rendered: alertContentRendered, parts: { content: alertContentPart } } = useAlertDialogContent({ dialog: alertDialog });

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
    <div v-bind="tabsRootPart">
      <div v-bind="tabsListPart" :ref="tabsListPart.ref" aria-label="Workspace settings">
        <button v-bind="tabGeneralPart" :ref="tabGeneralPart.ref">General</button>
        <button v-bind="tabTeamPart" :ref="tabTeamPart.ref">Team</button>
        <button v-bind="tabNotificationsPart" :ref="tabNotificationsPart.ref">Notifications</button>
      </div>

      <div v-if="generalRendered" v-bind="generalPanelPart" :ref="generalPanelPart.ref">
        <form @submit.prevent="saveSettings">
          <label>
            Workspace name
            <input v-model="workspaceName" type="text">
          </label>

          <button v-bind="planTriggerPart" :ref="planTriggerPart.ref" aria-label="Billing plan">
            <span v-bind="planValuePart" :ref="planValuePart.ref">{{ planDisplayText }}</span>
          </button>

          <Teleport v-if="planPortalRendered" to="body">
            <div v-if="planContentRendered" v-bind="planWrapPart" :ref="planWrapPart.ref">
              <div v-bind="planContentPart" :ref="planContentPart.ref">
                <div v-bind="planViewportPart" :ref="planViewportPart.ref">
                  <div v-bind="planStarterPart" :ref="planStarterPart.ref">
                    <span v-bind="planStarterTxtPart" :ref="planStarterTxtPart.ref">Starter</span>
                  </div>
                  <div v-bind="planProPart" :ref="planProPart.ref">
                    <span v-bind="planProTxtPart" :ref="planProTxtPart.ref">Pro</span>
                  </div>
                  <div v-bind="planEntPart" :ref="planEntPart.ref">
                    <span v-bind="planEntTxtPart" :ref="planEntTxtPart.ref">Enterprise</span>
                  </div>
                </div>
              </div>
            </div>
          </Teleport>

          <label data-agent-secret>
            Webhook signing secret
            <input v-model="apiToken" type="password">
          </label>

          <button type="submit">Save changes</button>
        </form>
      </div>

      <div v-if="teamRendered" v-bind="teamPanelPart" :ref="teamPanelPart.ref">
        <ul aria-label="Workspace members">
          <MemberRowComposable
            v-for="member in members"
            :key="member.id"
            :member="member"
            @role="setRole"
            @remove="askRemove"
          />
        </ul>
      </div>

      <div v-if="notificationsRendered" v-bind="notificationsPanelPart" :ref="notificationsPanelPart.ref">
        <div v-bind="accRootPart" :ref="accRootPart.ref">
          <div v-bind="secItemPart">
            <h3 v-bind="secHeaderPart">
              <button v-bind="secTriggerPart" :ref="secTriggerPart.ref">Security</button>
            </h3>
            <div v-if="secRendered" v-bind="secContentPart">
              <SwitchRowComposable id="csw-sec-alerts" v-model:checked="notifications.securityAlerts" label="Critical security alerts" />
              <SwitchRowComposable id="csw-sec-login" v-model:checked="notifications.loginAnomalies" label="Unusual sign-in locations" />
            </div>
          </div>

          <div v-bind="prodItemPart">
            <h3 v-bind="prodHeaderPart">
              <button v-bind="prodTriggerPart" :ref="prodTriggerPart.ref">Product</button>
            </h3>
            <div v-if="prodRendered" v-bind="prodContentPart">
              <SwitchRowComposable id="csw-prod-deploy" v-model:checked="notifications.deploySummaries" label="Deployment summaries" />
              <SwitchRowComposable id="csw-prod-inc" v-model:checked="notifications.incidentUpdates" label="Incident status changes" />
            </div>
          </div>

          <div v-bind="mktItemPart">
            <h3 v-bind="mktHeaderPart">
              <button v-bind="mktTriggerPart" :ref="mktTriggerPart.ref">Marketing</button>
            </h3>
            <div v-if="mktRendered" v-bind="mktContentPart">
              <SwitchRowComposable id="csw-mkt-digest" v-model:checked="notifications.productDigest" label="Monthly product digest" />
              <SwitchRowComposable id="csw-mkt-partner" v-model:checked="notifications.partnerOffers" label="Partner announcements" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <Teleport v-if="alertPortalRendered" to="body">
      <div v-if="alertContentRendered" v-bind="alertContentPart" :ref="alertContentPart.ref">
        <h2 v-bind="alertTitlePart" :ref="alertTitlePart.ref">
          Remove {{ pendingRemoval?.name ?? 'member' }}?
        </h2>
        <p v-bind="alertDescPart" :ref="alertDescPart.ref">
          They will immediately lose access to projects and deploy keys.
        </p>
        <button v-bind="alertCancelPart" :ref="alertCancelPart.ref">
          Cancel
        </button>
        <button
          v-bind="alertActionPart"
          :data-agent-confirm="`Remove ${pendingRemoval?.name ?? 'member'} from the workspace`"
          @click="confirmRemove"
        >
          Confirm removal
        </button>
      </div>
    </Teleport>

    <output data-out-name>{{ workspaceName }}</output>
    <output data-out-plan>{{ plan }}</output>
    <output data-out-saves>{{ saveCount }}</output>
    <output data-out-members>{{ members.length }}</output>
    <output data-out-digest>{{ notifications.productDigest }}</output>
  </div>
</template>
