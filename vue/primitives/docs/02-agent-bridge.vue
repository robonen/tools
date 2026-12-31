<!-- title: Agent Bridge playground -->
<script setup lang="ts">
import type {
  AgentAction,
  AgentStep,
  ObservedChange,
} from '@robonen/primitives/agent';
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
  SwitchRoot,
  SwitchThumb,
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from '@robonen/primitives';
import { createAgent } from '@robonen/primitives/agent';
import { computed, nextTick, onMounted, ref } from 'vue';

type MemberRole = 'Owner' | 'Admin' | 'Editor' | 'Viewer';

interface Member {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
}

const PLANS = [
  { value: 'starter', label: 'Starter' },
  { value: 'pro', label: 'Pro' },
  { value: 'enterprise', label: 'Enterprise' },
];

const INITIAL_MEMBERS: ReadonlyArray<readonly [string, MemberRole]> = [
  ['Ada Lovelace', 'Owner'],
  ['Alan Turing', 'Admin'],
  ['Grace Hopper', 'Admin'],
  ['Jordan Lee', 'Editor'],
  ['Margaret Hamilton', 'Editor'],
  ['Barbara Liskov', 'Editor'],
  ['Donald Knuth', 'Viewer'],
  ['Ken Thompson', 'Editor'],
  ['Dennis Ritchie', 'Viewer'],
  ['Frances Allen', 'Editor'],
  ['Leslie Lamport', 'Viewer'],
  ['Radia Perlman', 'Editor'],
  ['Shafi Goldwasser', 'Viewer'],
  ['Tim Berners-Lee', 'Viewer'],
  ['Linus Torvalds', 'Editor'],
  ['Adele Goldberg', 'Viewer'],
  ['John Carmack', 'Editor'],
  ['Sophie Wilson', 'Viewer'],
  ['Yukihiro Matsumoto', 'Viewer'],
  ['Guido van Rossum', 'Viewer'],
  ['Anders Hejlsberg', 'Editor'],
  ['Bjarne Stroustrup', 'Viewer'],
  ['Brendan Eich', 'Viewer'],
  ['Hedy Lamarr', 'Viewer'],
];

function buildMembers(): Member[] {
  return INITIAL_MEMBERS.map(([name, role], index) => ({
    id: `m-${index + 1}`,
    name,
    email: `${name.toLowerCase().replaceAll(/[^a-z]+/g, '.')}@northstar.dev`,
    role,
  }));
}

const stageEl = ref<HTMLElement | null>(null);

// ── Workspace Settings State ────────────────────────────────────────────────
const activeTab = ref('general');
const workspaceName = ref('Northstar Labs');
const billingPlan = ref('pro');
const signingSecret = ref('whsec_live_98fa01c4b7e2');
const savedBanner = ref('');

const members = ref<Member[]>(buildMembers());
const pendingRemoval = ref<Member | null>(null);
const confirmDialogOpen = ref(false);

const openSection = ref<string | undefined>('security');
const notifications = ref({
  securityAlerts: true,
  loginAnomalies: true,
  deploySummaries: true,
  incidentUpdates: false,
  productDigest: false,
  partnerOffers: false,
});

// ── Human-in-the-loop Approval Gate (`data-agent-confirm`) ──────────────────
const pendingApproval = ref<{
  action: AgentAction;
  decide: (approved: boolean) => void;
} | null>(null);

function requestApproval(action: AgentAction): boolean | Promise<boolean> {
  if (!action.confirm)
    return true;

  return new Promise<boolean>((resolve) => {
    pendingApproval.value = {
      action,
      decide: (approved: boolean) => {
        pendingApproval.value = null;
        resolve(approved);
      },
    };
  });
}

// ── Scoped Agent Instance ───────────────────────────────────────────────────
const agent = createAgent({
  root: () => stageEl.value,
  allow: requestApproval,
});
agent.provide();

const toolCalls = ref(0);
const wireBytes = ref(0);
const running = ref(false);
const consoleTitle = ref('Ready — pick a scenario or interact manually');
const consoleOutput = ref('');
const events = ref<Array<ObservedChange & { id: number }>>([]);
let nextEventId = 1;

const customStepsJson = ref(JSON.stringify({
  steps: [
    { ref: 'Workspace name', action: 'setValue', args: ['Orbital Studio'] },
    { ref: 'Billing plan', action: 'setValue', args: ['Enterprise'] },
    { ref: 'Save changes', action: 'press' },
    { ref: 'Notifications > Marketing > Monthly product digest', action: 'setChecked', args: [true] },
    { ref: 'Team > Margaret Hamilton', action: 'select', args: ['Make admin'] },
  ],
}, null, 2));

onMounted(() => {
  agent.subscribe((change) => {
    events.value = [{ ...change, id: nextEventId++ }, ...events.value].slice(0, 18);
  });
  const snap = agent.snapshot();
  consoleTitle.value = `Initial snapshot() · ${snap.length} active controls`;
  consoleOutput.value = JSON.stringify(snap, null, 2);
});

const formattedBytes = computed(() => {
  if (wireBytes.value === 0)
    return '0 B';
  return wireBytes.value < 1024
    ? `${wireBytes.value} B`
    : `${(wireBytes.value / 1024).toFixed(2)} KB`;
});

function setRole(id: string, role: MemberRole) {
  members.value = members.value.map(m => (m.id === id ? { ...m, role } : m));
}

function askRemove(member: Member) {
  pendingRemoval.value = member;
  confirmDialogOpen.value = true;
}

function confirmRemove() {
  if (!pendingRemoval.value)
    return;
  const removedName = pendingRemoval.value.name;
  const targetId = pendingRemoval.value.id;
  members.value = members.value.filter(m => m.id !== targetId);
  pendingRemoval.value = null;
  confirmDialogOpen.value = false;
  savedBanner.value = `Removed ${removedName} from workspace`;
}

function saveGeneral() {
  savedBanner.value = `Saved "${workspaceName.value}" (${billingPlan.value.toUpperCase()})`;
}

async function runBatchSetup() {
  if (running.value)
    return;
  running.value = true;
  try {
    const payload: { steps: AgentStep[] } = {
      steps: [
        { ref: 'Workspace name', action: 'setValue', args: ['Orbital Studio'] },
        { ref: 'Billing plan', action: 'setValue', args: ['Enterprise'] },
        { ref: 'Save changes', action: 'press' },
        { ref: 'Notifications > Marketing > Monthly product digest', action: 'setChecked', args: [true] },
        { ref: 'Team > Margaret Hamilton', action: 'select', args: ['Make admin'] },
      ],
    };
    customStepsJson.value = JSON.stringify(payload, null, 2);
    toolCalls.value += 1;
    wireBytes.value += JSON.stringify(payload).length;
    const res = await agent.act(payload);
    const out = JSON.stringify(res, null, 2);
    wireBytes.value += JSON.stringify(res).length;
    consoleTitle.value = `act() · 5 steps across 3 tabs (${res.ok ? 'ok' : 'error'})`;
    consoleOutput.value = out;
  }
  finally {
    running.value = false;
  }
}

async function runGuardedRemoval() {
  if (running.value)
    return;
  const jordan = members.value.find(m => m.name === 'Jordan Lee') ?? members.value[3] ?? members.value[1];
  if (!jordan)
    return;

  running.value = true;
  try {
    // Call 1: Open member's menu on Team tab and select Remove member → opens AlertDialog
    const openStep: { steps: AgentStep[] } = {
      steps: [{ ref: `Team > ${jordan.name}`, action: 'select', args: ['Remove member'] }],
    };
    toolCalls.value += 1;
    wireBytes.value += JSON.stringify(openStep).length;
    const res1 = await agent.act(openStep);
    wireBytes.value += JSON.stringify(res1).length;
    consoleTitle.value = `Call 1: act() opened AlertDialog — awaiting human confirmation…`;
    consoleOutput.value = JSON.stringify(res1, null, 2);

    // Call 2: Press Confirm removal (triggers `data-agent-confirm` -> `allow` banner!)
    const confirmStep: { steps: AgentStep[] } = {
      steps: [{ ref: 'alert-dialog', action: 'press', args: ['Confirm removal'] }],
    };
    customStepsJson.value = JSON.stringify(confirmStep, null, 2);
    toolCalls.value += 1;
    wireBytes.value += JSON.stringify(confirmStep).length;
    const res2 = await agent.act(confirmStep);
    wireBytes.value += JSON.stringify(res2).length;
    consoleTitle.value = `Call 2: act() confirm removal (${res2.ok ? 'approved' : 'refused'})`;
    consoleOutput.value = JSON.stringify(res2, null, 2);
  }
  finally {
    running.value = false;
  }
}

function runSnapshot() {
  toolCalls.value += 1;
  wireBytes.value += 2;
  const snap = agent.snapshot();
  wireBytes.value += JSON.stringify(snap).length;
  consoleTitle.value = `snapshot() · ${snap.length} entries`;
  consoleOutput.value = JSON.stringify(snap, null, 2);
}

async function runQueryMembers() {
  const q = { text: 'Editor', closed: true };
  toolCalls.value += 1;
  wireBytes.value += JSON.stringify(q).length;
  const res = await agent.query(q);
  wireBytes.value += JSON.stringify(res).length;
  consoleTitle.value = `query(${JSON.stringify(q)})`;
  consoleOutput.value = JSON.stringify(res, null, 2);
}

async function runCustomSteps() {
  if (running.value)
    return;
  running.value = true;
  try {
    const parsed = JSON.parse(customStepsJson.value) as { steps: AgentStep[] };
    toolCalls.value += 1;
    wireBytes.value += JSON.stringify(parsed).length;
    const res = await agent.act(parsed);
    wireBytes.value += JSON.stringify(res).length;
    consoleTitle.value = `Custom act() (${res.ok ? 'ok' : 'error'})`;
    consoleOutput.value = JSON.stringify(res, null, 2);
  }
  catch (err) {
    consoleTitle.value = 'Invalid JSON in custom steps';
    consoleOutput.value = String((err as Error)?.message ?? err);
  }
  finally {
    running.value = false;
  }
}

async function resetPlayground() {
  pendingApproval.value?.decide(false);
  confirmDialogOpen.value = false;
  pendingRemoval.value = null;
  activeTab.value = 'general';
  workspaceName.value = 'Northstar Labs';
  billingPlan.value = 'pro';
  signingSecret.value = 'whsec_live_98fa01c4b7e2';
  savedBanner.value = '';
  members.value = buildMembers();
  openSection.value = 'security';
  notifications.value = {
    securityAlerts: true,
    loginAnomalies: true,
    deploySummaries: true,
    incidentUpdates: false,
    productDigest: false,
    partnerOffers: false,
  };
  toolCalls.value = 0;
  wireBytes.value = 0;
  events.value = [];
  await nextTick();
  const snap = agent.snapshot();
  consoleTitle.value = `Reset · ${snap.length} active controls`;
  consoleOutput.value = JSON.stringify(snap, null, 2);
}

const setupSnippet = `import { createApp } from 'vue';
import { createAgent, registerTools } from '@robonen/primitives/agent';
import App from './App.vue';

const agent = createAgent({
  allow: async (step) => {
    if (!step.confirm) return true;
    return window.confirm(\`Allow agent: \${step.confirm}?\`);
  },
});

createApp(App).use(agent).mount('#app');

// Optional: expose snapshot / query / act to browser WebMCP agents
registerTools(agent, { allow: step => !step.confirm });`;
</script>

<template>
  <div class="docs-section space-y-8">
    <div class="prose-docs">
      <h1>Agent Bridge playground</h1>
      <p>
        <code>@robonen/primitives/agent</code> lets AI and browser WebMCP agents drive real Vue
        interfaces through three compact tools — <code>snapshot</code>, <code>query</code>, and
        <code>act</code> — without scraping a 40 KB accessibility tree or brittle CSS selectors.
        Because every primitive registers from its L2 composable (<code>useAgentDescriptor</code>),
        the bridge works identically in <strong>VDOM</strong>, <strong>Vue 3.6 Vapor</strong>, and
        <strong>composable-only</strong> markup, with zero overhead when no agent is installed.
      </p>
    </div>

    <ClientOnly>
      <!-- Telemetry & Scenario Toolbar -->
      <div class="rounded-xl border border-border bg-bg-elevated p-4 space-y-3">
        <div class="flex items-center justify-between gap-3 flex-wrap">
          <div class="flex items-center gap-4 flex-wrap text-xs font-mono">
            <div class="flex items-center gap-1.5">
              <span class="text-fg-subtle">calls:</span>
              <span class="font-semibold text-fg tabular-nums">{{ toolCalls }}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="text-fg-subtle">wire payload:</span>
              <span class="font-semibold text-accent-text tabular-nums">{{ formattedBytes }}</span>
              <span class="text-fg-subtle">(vs ~40 KB a11y dump)</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="text-fg-subtle">members:</span>
              <span class="font-semibold text-fg tabular-nums">{{ members.length }}</span>
            </div>
          </div>

          <button type="button" class="demo-btn text-xs py-1 px-2.5" @click="resetPlayground">
            Reset state
          </button>
        </div>

        <div class="flex flex-wrap gap-2 pt-1 border-t border-border">
          <button
            type="button"
            class="demo-btn-primary text-xs py-1.5 px-3"
            :disabled="running"
            @click="runBatchSetup"
          >
            ▶ 1-call cross-tab batch (5 steps)
          </button>
          <button
            type="button"
            class="demo-btn text-xs py-1.5 px-3"
            :disabled="running"
            @click="runGuardedRemoval"
          >
            ⚠ Remove Jordan Lee (confirm gate)
          </button>
          <button
            type="button"
            class="demo-btn text-xs py-1.5 px-3"
            @click="runSnapshot"
          >
            snapshot()
          </button>
          <button
            type="button"
            class="demo-btn text-xs py-1.5 px-3"
            @click="runQueryMembers"
          >
            query({ text: "Editor" })
          </button>
        </div>

        <!-- Live Human-in-the-loop Confirmation Banner -->
        <div
          v-if="pendingApproval"
          class="rounded-lg border border-amber-400/60 bg-amber-50/90 dark:bg-amber-500/10 p-3 flex items-center justify-between gap-3 flex-wrap"
        >
          <div class="min-w-0">
            <div class="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              data-agent-confirm · Human approval required
            </div>
            <div class="text-sm text-fg mt-0.5">
              Agent wants to execute <code>{{ pendingApproval.action.action }}</code> on
              <strong>{{ pendingApproval.action.label ?? pendingApproval.action.component }}</strong>:
              “{{ pendingApproval.action.confirm }}”
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              class="demo-btn text-xs py-1 px-3"
              @click="pendingApproval.decide(false)"
            >
              Refuse
            </button>
            <button
              type="button"
              class="demo-btn-primary text-xs py-1 px-3"
              @click="pendingApproval.decide(true)"
            >
              Approve action
            </button>
          </div>
        </div>
      </div>

      <!-- Interactive Workspace Settings Stage -->
      <div ref="stageEl" class="rounded-xl border border-border bg-bg-elevated overflow-hidden">
        <div class="px-5 py-3.5 border-b border-border bg-bg-subtle flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div class="comment-label">interactive target ui</div>
            <div class="font-semibold text-sm text-fg">{{ workspaceName }} · Workspace Settings</div>
          </div>
          <span
            v-if="savedBanner"
            class="font-mono text-xs px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20"
          >
            ✓ {{ savedBanner }}
          </span>
        </div>

        <TabsRoot v-model="activeTab" class="p-5">
          <TabsList
            aria-label="Workspace settings"
            class="inline-flex p-1 rounded-lg bg-bg-inset border border-border mb-5 gap-1"
          >
            <TabsTrigger
              value="general"
              class="px-3 py-1.5 rounded-md text-xs font-medium text-fg-muted data-[state=active]:bg-bg-elevated data-[state=active]:text-fg data-[state=active]:shadow-2xs transition cursor-pointer"
            >
              General
            </TabsTrigger>
            <TabsTrigger
              value="team"
              class="px-3 py-1.5 rounded-md text-xs font-medium text-fg-muted data-[state=active]:bg-bg-elevated data-[state=active]:text-fg data-[state=active]:shadow-2xs transition cursor-pointer"
            >
              Team ({{ members.length }})
            </TabsTrigger>
            <TabsTrigger
              value="notifications"
              class="px-3 py-1.5 rounded-md text-xs font-medium text-fg-muted data-[state=active]:bg-bg-elevated data-[state=active]:text-fg data-[state=active]:shadow-2xs transition cursor-pointer"
            >
              Notifications
            </TabsTrigger>
          </TabsList>

          <!-- Tab 1: General -->
          <TabsContent value="general">
            <form class="space-y-4 max-w-md" @submit.prevent="saveGeneral">
              <label class="block space-y-1.5">
                <span class="text-xs font-medium text-fg-muted">Workspace name</span>
                <input v-model="workspaceName" type="text" class="demo-input">
              </label>

              <div class="space-y-1.5">
                <span class="block text-xs font-medium text-fg-muted">Billing plan</span>
                <SelectRoot v-model="billingPlan" :items="PLANS">
                  <SelectTrigger
                    aria-label="Billing plan"
                    class="demo-input flex items-center justify-between cursor-pointer text-left"
                  >
                    <SelectValue placeholder="Choose plan" />
                    <span class="text-fg-subtle text-xs">▾</span>
                  </SelectTrigger>
                  <SelectPortal>
                    <SelectContent
                      position="popper"
                      :side-offset="4"
                      class="z-50 min-w-48 rounded-lg border border-border bg-bg-elevated p-1 shadow-lg"
                    >
                      <SelectViewport>
                        <SelectItem
                          v-for="item in PLANS"
                          :key="item.value"
                          :value="item.value"
                          class="flex items-center justify-between px-3 py-1.5 text-sm rounded-md text-fg cursor-pointer data-highlighted:bg-bg-inset outline-none"
                        >
                          <SelectItemText>{{ item.label }}</SelectItemText>
                          <SelectItemIndicator class="text-xs text-accent-text">✓</SelectItemIndicator>
                        </SelectItem>
                      </SelectViewport>
                    </SelectContent>
                  </SelectPortal>
                </SelectRoot>
              </div>

              <label data-agent-secret class="block space-y-1.5">
                <span class="flex items-center gap-2 text-xs font-medium text-fg-muted">
                  Webhook signing secret
                  <span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-bg-inset border border-border text-fg-subtle">
                    data-agent-secret → [redacted]
                  </span>
                </span>
                <input v-model="signingSecret" type="password" class="demo-input font-mono">
              </label>

              <div class="pt-1">
                <button type="submit" class="demo-btn-primary">
                  Save changes
                </button>
              </div>
            </form>
          </TabsContent>

          <!-- Tab 2: 24 Team Members with DropdownMenus -->
          <TabsContent value="team">
            <div class="max-h-80 overflow-y-auto rounded-lg border border-border divide-y divide-border">
              <ul aria-label="Workspace members" class="divide-y divide-border">
                <li
                  v-for="member in members"
                  :key="member.id"
                  class="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm hover:bg-bg-subtle transition-colors"
                >
                  <div class="min-w-0">
                    <div class="font-medium text-fg truncate">{{ member.name }}</div>
                    <div class="text-xs text-fg-subtle font-mono truncate">{{ member.email }}</div>
                  </div>

                  <div class="flex items-center gap-2.5 shrink-0">
                    <span
                      :class="[
                        'font-mono text-[11px] px-2 py-0.5 rounded border',
                        member.role === 'Admin' || member.role === 'Owner'
                          ? 'bg-accent-subtle text-accent-text border-accent-subtle'
                          : 'bg-bg-inset text-fg-muted border-border',
                      ]"
                    >
                      {{ member.role }}
                    </span>

                    <DropdownMenuRoot>
                      <DropdownMenuTrigger
                        :aria-label="member.name"
                        class="demo-btn px-2 py-1 text-xs font-mono"
                      >
                        •••
                      </DropdownMenuTrigger>
                      <DropdownMenuPortal>
                        <DropdownMenuContent
                          :side-offset="4"
                          align="end"
                          class="z-50 min-w-44 rounded-lg border border-border bg-bg-elevated p-1 shadow-lg"
                        >
                          <DropdownMenuItem
                            class="px-2.5 py-1.5 text-xs rounded-md text-fg cursor-pointer data-highlighted:bg-bg-inset outline-none"
                            @select="setRole(member.id, 'Admin')"
                          >
                            Make admin
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            class="px-2.5 py-1.5 text-xs rounded-md text-fg cursor-pointer data-highlighted:bg-bg-inset outline-none"
                            @select="setRole(member.id, 'Viewer')"
                          >
                            Make viewer
                          </DropdownMenuItem>
                          <DropdownMenuSeparator class="my-1 h-px bg-border" />
                          <DropdownMenuItem
                            class="px-2.5 py-1.5 text-xs rounded-md text-red-600 dark:text-red-400 cursor-pointer data-highlighted:bg-red-500/10 outline-none"
                            @select="askRemove(member)"
                          >
                            Remove member
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenuPortal>
                    </DropdownMenuRoot>
                  </div>
                </li>
              </ul>
            </div>
          </TabsContent>

          <!-- Tab 3: Accordion of Notification Switches -->
          <TabsContent value="notifications">
            <AccordionRoot
              v-model="openSection"
              type="single"
              collapsible
              class="rounded-lg border border-border divide-y divide-border"
            >
              <AccordionItem value="security">
                <AccordionHeader>
                  <AccordionTrigger class="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-fg hover:bg-bg-subtle cursor-pointer">
                    <span>Security</span>
                    <span aria-hidden="true" class="font-mono text-xs text-fg-subtle">{{ openSection === 'security' ? '−' : '+' }}</span>
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionContent class="px-4 pb-3.5 pt-1 space-y-3 bg-bg-subtle/50">
                  <div class="flex items-center justify-between gap-4">
                    <label for="pg-sec-alerts" class="text-sm text-fg cursor-pointer">Critical security alerts</label>
                    <SwitchRoot
                      id="pg-sec-alerts"
                      v-model="notifications.securityAlerts"
                      class="w-9 h-5 rounded-full bg-bg-inset border border-border data-[state=checked]:bg-accent data-[state=checked]:border-accent p-0.5 transition-colors cursor-pointer"
                    >
                      <SwitchThumb class="block w-3.5 h-3.5 rounded-full bg-fg transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-accent-fg" />
                    </SwitchRoot>
                  </div>
                  <div class="flex items-center justify-between gap-4">
                    <label for="pg-sec-login" class="text-sm text-fg cursor-pointer">Unusual sign-in locations</label>
                    <SwitchRoot
                      id="pg-sec-login"
                      v-model="notifications.loginAnomalies"
                      class="w-9 h-5 rounded-full bg-bg-inset border border-border data-[state=checked]:bg-accent data-[state=checked]:border-accent p-0.5 transition-colors cursor-pointer"
                    >
                      <SwitchThumb class="block w-3.5 h-3.5 rounded-full bg-fg transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-accent-fg" />
                    </SwitchRoot>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="product">
                <AccordionHeader>
                  <AccordionTrigger class="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-fg hover:bg-bg-subtle cursor-pointer">
                    <span>Product</span>
                    <span aria-hidden="true" class="font-mono text-xs text-fg-subtle">{{ openSection === 'product' ? '−' : '+' }}</span>
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionContent class="px-4 pb-3.5 pt-1 space-y-3 bg-bg-subtle/50">
                  <div class="flex items-center justify-between gap-4">
                    <label for="pg-prod-deploy" class="text-sm text-fg cursor-pointer">Deployment summaries</label>
                    <SwitchRoot
                      id="pg-prod-deploy"
                      v-model="notifications.deploySummaries"
                      class="w-9 h-5 rounded-full bg-bg-inset border border-border data-[state=checked]:bg-accent data-[state=checked]:border-accent p-0.5 transition-colors cursor-pointer"
                    >
                      <SwitchThumb class="block w-3.5 h-3.5 rounded-full bg-fg transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-accent-fg" />
                    </SwitchRoot>
                  </div>
                  <div class="flex items-center justify-between gap-4">
                    <label for="pg-prod-inc" class="text-sm text-fg cursor-pointer">Incident status changes</label>
                    <SwitchRoot
                      id="pg-prod-inc"
                      v-model="notifications.incidentUpdates"
                      class="w-9 h-5 rounded-full bg-bg-inset border border-border data-[state=checked]:bg-accent data-[state=checked]:border-accent p-0.5 transition-colors cursor-pointer"
                    >
                      <SwitchThumb class="block w-3.5 h-3.5 rounded-full bg-fg transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-accent-fg" />
                    </SwitchRoot>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="marketing">
                <AccordionHeader>
                  <AccordionTrigger class="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-fg hover:bg-bg-subtle cursor-pointer">
                    <span>Marketing</span>
                    <span aria-hidden="true" class="font-mono text-xs text-fg-subtle">{{ openSection === 'marketing' ? '−' : '+' }}</span>
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionContent class="px-4 pb-3.5 pt-1 space-y-3 bg-bg-subtle/50">
                  <div class="flex items-center justify-between gap-4">
                    <label for="pg-mkt-digest" class="text-sm text-fg cursor-pointer">Monthly product digest</label>
                    <SwitchRoot
                      id="pg-mkt-digest"
                      v-model="notifications.productDigest"
                      class="w-9 h-5 rounded-full bg-bg-inset border border-border data-[state=checked]:bg-accent data-[state=checked]:border-accent p-0.5 transition-colors cursor-pointer"
                    >
                      <SwitchThumb class="block w-3.5 h-3.5 rounded-full bg-fg transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-accent-fg" />
                    </SwitchRoot>
                  </div>
                  <div class="flex items-center justify-between gap-4">
                    <label for="pg-mkt-partner" class="text-sm text-fg cursor-pointer">Partner announcements</label>
                    <SwitchRoot
                      id="pg-mkt-partner"
                      v-model="notifications.partnerOffers"
                      class="w-9 h-5 rounded-full bg-bg-inset border border-border data-[state=checked]:bg-accent data-[state=checked]:border-accent p-0.5 transition-colors cursor-pointer"
                    >
                      <SwitchThumb class="block w-3.5 h-3.5 rounded-full bg-fg transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-accent-fg" />
                    </SwitchRoot>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </AccordionRoot>
          </TabsContent>
        </TabsRoot>

        <!-- Modal AlertDialog with data-agent-confirm -->
        <AlertDialogRoot v-model:open="confirmDialogOpen">
          <AlertDialogPortal>
            <AlertDialogOverlay class="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px]" />
            <AlertDialogContent
              class="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-bg-elevated p-5 shadow-xl"
            >
              <AlertDialogTitle class="text-base font-semibold text-fg">
                Remove {{ pendingRemoval?.name ?? 'member' }}?
              </AlertDialogTitle>
              <AlertDialogDescription class="mt-1.5 text-sm text-fg-muted">
                They will immediately lose access to projects, environments, and deploy keys.
              </AlertDialogDescription>
              <div class="mt-5 flex items-center justify-end gap-2">
                <AlertDialogCancel class="demo-btn text-xs">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  :data-agent-confirm="`Remove ${pendingRemoval?.name ?? 'member'} from the workspace`"
                  class="inline-flex cursor-pointer items-center justify-center rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 transition"
                  @click="confirmRemove"
                >
                  Confirm removal
                </AlertDialogAction>
              </div>
            </AlertDialogContent>
          </AlertDialogPortal>
        </AlertDialogRoot>
      </div>

      <!-- Agent Inspector & Custom Step Runner -->
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div class="rounded-xl border border-border bg-bg-elevated overflow-hidden flex flex-col">
          <div class="px-4 py-2.5 border-b border-border bg-bg-subtle flex items-center justify-between gap-2">
            <span class="font-mono text-xs text-fg font-medium truncate">{{ consoleTitle }}</span>
          </div>
          <pre class="p-4 m-0 text-xs font-mono text-fg-muted overflow-auto max-h-80 flex-1 leading-relaxed">{{ consoleOutput }}</pre>
        </div>

        <div class="space-y-4">
          <div class="rounded-xl border border-border bg-bg-elevated overflow-hidden">
            <div class="px-4 py-2.5 border-b border-border bg-bg-subtle flex items-center justify-between gap-2">
              <span class="font-mono text-xs text-fg font-medium">Custom act({ steps })</span>
              <button
                type="button"
                class="demo-btn-primary text-xs py-1 px-2.5"
                :disabled="running"
                @click="runCustomSteps"
              >
                Run JSON
              </button>
            </div>
            <textarea
              v-model="customStepsJson"
              rows="8"
              spellcheck="false"
              class="w-full p-3 bg-bg text-xs font-mono text-fg border-0 focus:outline-none resize-y"
            />
          </div>

          <div class="rounded-xl border border-border bg-bg-elevated overflow-hidden">
            <div class="px-4 py-2.5 border-b border-border bg-bg-subtle flex items-center justify-between">
              <span class="font-mono text-xs text-fg font-medium">subscribe() live stream</span>
              <span class="font-mono text-[11px] text-fg-subtle">agent · mouse · keyboard</span>
            </div>
            <div class="p-3 max-h-40 overflow-y-auto space-y-1.5 font-mono text-xs">
              <div v-if="events.length === 0" class="text-fg-subtle py-2 text-center">
                // click any control or run an agent step…
              </div>
              <div
                v-for="ev in events"
                :key="ev.id"
                class="flex items-center justify-between gap-2 px-2 py-1 rounded bg-bg-subtle"
              >
                <span class="truncate text-fg">
                  <span class="text-fg-subtle">{{ ev.ref }}</span>
                  {{ ev.label ?? ev.component }}.{{ ev.key }} = <strong>{{ JSON.stringify(ev.value) }}</strong>
                </span>
                <span
                  :class="[
                    'text-[10px] px-1.5 py-0.25 rounded shrink-0 border',
                    ev.source === 'agent'
                      ? 'bg-accent-subtle text-accent-text border-accent-subtle'
                      : 'bg-bg-inset text-fg-muted border-border',
                  ]"
                >
                  {{ ev.source }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ClientOnly>

    <div class="prose-docs">
      <h2>How it works</h2>
      <ul>
        <li>
          <strong>Auto-opening containers:</strong> A single <code>act</code> step such as
          <code>"Notifications &gt; Marketing &gt; Monthly product digest"</code> switches the
          inactive <code>Tabs</code> panel and opens the collapsed <code>AccordionItem</code> before
          toggling the <code>Switch</code>; targeting <code>"Team &gt; Margaret Hamilton"</code>
          opens her closed <code>DropdownMenu</code> and selects the item.
        </li>
        <li>
          <strong>Human confirmation &amp; redaction:</strong> Marking destructive actions with
          <code>data-agent-confirm="…"</code> halts execution unless <code>allow(step)</code>
          approves it. Marking sensitive fields with <code>data-agent-secret</code> (or
          <code>type="password"</code>) redacts their values to <code>"[redacted]"</code> across
          <code>snapshot</code>, <code>act</code>, and <code>subscribe</code>.
        </li>
      </ul>

      <h2>Installation</h2>
    </div>

    <DocsCode :code="setupSnippet" lang="ts" />
  </div>
</template>
