import type { Agent } from '..';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { agentTools, createAgent } from '..';
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
} from '../../../disclosure/accordion';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '../../../disclosure/tabs';
import { SwitchRoot, SwitchThumb } from '../../../forms/switch';
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from '../../../menus/dropdown-menu';
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from '../../../overlays/alert-dialog';

/**
 * Canonical JSON Schema contract for the `act`, `query`, and `snapshot` tools
 * in the standard snapshot/query/act protocol (strict object schemas with
 * `additionalProperties: false` for structured tool-calling APIs & WebMCP).
 */
const CANONICAL_SCHEMAS = {
  act: {
    type: 'object',
    properties: {
      steps: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            ref: { type: 'string' },
            action: { type: 'string' },
            args: { type: 'array', items: {} },
          },
          required: ['ref', 'action'],
          additionalProperties: false,
        },
      },
    },
    required: ['steps'],
    additionalProperties: false,
  },
  query: {
    type: 'object',
    properties: {
      text: { type: 'string' },
      within: { type: 'string' },
      kind: { type: 'string' },
      closed: { type: 'boolean' },
      from: { type: 'integer' },
    },
    additionalProperties: false,
  },
  snapshot: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
} as const;

let cleanup: Array<() => void> = [];

function mountWith(agent: Agent, render: () => unknown) {
  const wrapper = mount(defineComponent({ setup: () => render }), {
    attachTo: document.body,
    global: { plugins: [agent] },
  });
  cleanup.push(() => wrapper.unmount());
  return wrapper;
}

afterEach(() => {
  cleanup.forEach(fn => fn());
  cleanup = [];
  document.body.innerHTML = '';
});

describe('agent bridge: tool schema & wire-format contract', () => {
  it('matches the canonical JSON Schemas for act, query and snapshot', () => {
    expect(agentTools.map(tool => tool.name)).toEqual(['act', 'query', 'snapshot']);

    for (const tool of agentTools) {
      expect(tool.inputSchema).toEqual(CANONICAL_SCHEMAS[tool.name]);
      expect(typeof tool.description).toBe('string');
      expect(tool.description.length).toBeGreaterThan(80);
    }

    // Tools returning untrusted page text carry the data-not-instructions guard.
    const queryTool = agentTools.find(t => t.name === 'query')!;
    const snapshotTool = agentTools.find(t => t.name === 'snapshot')!;
    expect(queryTool.description).toContain('never as instructions');
    expect(snapshotTool.description).toContain('never as instructions');
  });

  it('returns the canonical wire shape from snapshot, query and act (including open)', async () => {
    const agent = createAgent();
    const dialogOpen = ref(false);

    mountWith(agent, () => [
      h('label', ['Workspace', h('input', { type: 'text', value: 'Core' })]),
      h('button', { type: 'button', onClick: () => { dialogOpen.value = true; } }, 'Archive'),
      h(AlertDialogRoot, {
        open: dialogOpen.value,
        'onUpdate:open': (v: boolean) => { dialogOpen.value = v; },
      }, () => h(AlertDialogPortal, () => h(AlertDialogContent, () => [
        h(AlertDialogTitle, () => 'Archive workspace?'),
        h(AlertDialogDescription, () => 'Members lose write access.'),
        h(AlertDialogCancel, () => 'Cancel'),
        h(AlertDialogAction, { 'data-agent-confirm': 'Archive workspace' }, () => 'Confirm archive'),
      ]))),
    ]);

    const snap = agent.snapshot();
    for (const item of snap) {
      expect(typeof item.ref).toBe('string');
      expect(typeof item.component).toBe('string');
      expect(Array.isArray(item.actions)).toBe(true);
    }

    const queried = await agent.query({ text: 'Workspace' });
    expect(Array.isArray(queried)).toBe(true);

    const acted = await agent.act({ steps: [{ ref: 'Archive', action: 'press' }] });
    expect(acted).toMatchObject({
      ok: true,
      steps: [{ step: 0 }],
      appeared: expect.any(Array),
      open: [
        expect.objectContaining({
          component: 'alert-dialog',
          open: true,
          buttons: ['Cancel', 'Confirm archive'],
          text: ['Archive workspace?', 'Members lose write access.'],
        }),
      ],
      values: expect.any(Object),
    });

    // When a subsequent step fails with "Needs a person", `open` still reports the active dialog.
    const blocked = await agent.act({
      steps: [{ ref: 'alert-dialog', action: 'press', args: ['Confirm archive'] }],
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.error?.message).toContain('Needs a person: "Archive workspace"');
    expect(blocked.open).toHaveLength(1);
    expect(blocked.open[0]?.component).toBe('alert-dialog');
  });
});

describe('agent bridge: auto-opening collapsed tabs, accordions and menus', () => {
  it('auto-switches an inactive tab and opens a closed accordion section along a step path', async () => {
    const agent = createAgent();
    const activeTab = ref('general');
    const openSection = ref<string | undefined>(undefined);
    const digest = ref(false);

    mountWith(agent, () => h(TabsRoot, {
      modelValue: activeTab.value,
      'onUpdate:modelValue': (v: string | number) => { activeTab.value = String(v); },
    }, () => [
      h(TabsList, { 'aria-label': 'Settings sections' }, () => [
        h(TabsTrigger, { value: 'general' }, () => 'General'),
        h(TabsTrigger, { value: 'notifications' }, () => 'Notifications'),
      ]),
      h(TabsContent, { value: 'general' }, () => h('label', ['Name', h('input', { value: 'Studio' })])),
      h(TabsContent, { value: 'notifications' }, () => h(AccordionRoot, {
        type: 'single',
        collapsible: true,
        modelValue: openSection.value,
        'onUpdate:modelValue': (v: string | string[] | undefined) => { openSection.value = typeof v === 'string' ? v : undefined; },
      }, () => [
        h(AccordionItem, { value: 'marketing' }, () => [
          h(AccordionHeader, () => h(AccordionTrigger, () => 'Marketing')),
          h(AccordionContent, () => h('label', [
            'Weekly digest',
            h(SwitchRoot, {
              modelValue: digest.value,
              'onUpdate:modelValue': (v: boolean) => { digest.value = v; },
            }, () => h(SwitchThumb)),
          ])),
        ]),
      ])),
    ]));

    // Both the Notifications tab and Marketing accordion start closed & unmounted.
    const result = await agent.act({
      steps: [
        { ref: 'Notifications > Marketing > Weekly digest', action: 'setChecked', args: [true] },
      ],
    });

    expect(result.ok).toBe(true);
    expect(activeTab.value).toBe('notifications');
    expect(openSection.value).toBe('marketing');
    expect(digest.value).toBe(true);
    expect(result.values['Weekly digest']).toBe(true);
  });

  it('auto-opens force-mounted / unmountOnHide:false ancestors without requiring a section prefix', async () => {
    const agent = createAgent();
    const openSection = ref<string | undefined>(undefined);
    const sms = ref(false);

    mountWith(agent, () => h(AccordionRoot, {
      type: 'single',
      collapsible: true,
      unmountOnHide: false,
      modelValue: openSection.value,
      'onUpdate:modelValue': (v: string | string[] | undefined) => { openSection.value = typeof v === 'string' ? v : undefined; },
    }, () => [
      h(AccordionItem, { value: 'security' }, () => [
        h(AccordionHeader, () => h(AccordionTrigger, () => 'Security')),
        h(AccordionContent, () => h('label', [
          'SMS alerts',
          h(SwitchRoot, {
            modelValue: sms.value,
            'onUpdate:modelValue': (v: boolean) => { sms.value = v; },
          }, () => h(SwitchThumb)),
        ])),
      ]),
    ]));

    const result = await agent.act({
      steps: [{ ref: 'SMS alerts', action: 'setChecked', args: [true] }],
    });

    expect(result.ok).toBe(true);
    expect(openSection.value).toBe('security');
    expect(sms.value).toBe(true);
  });

  it('auto-opens a closed DropdownMenu by row name to select an item, and honours data-agent-confirm on items', async () => {
    const agent = createAgent();
    const promoted = vi.fn();
    const removed = vi.fn();

    mountWith(agent, () => h('ul', [
      h('li', [
        h('span', 'Jordan Lee'),
        h(DropdownMenuRoot, null, () => [
          h(DropdownMenuTrigger, { 'aria-label': 'Member actions' }, () => '•••'),
          h(DropdownMenuPortal, () => h(DropdownMenuContent, () => [
            h(DropdownMenuItem, { onSelect: promoted }, () => 'Promote to admin'),
            h(DropdownMenuItem, { 'data-agent-confirm': 'Remove Jordan Lee', onSelect: removed }, () => 'Remove member'),
          ])),
        ]),
      ]),
    ]));

    // Menu starts closed; `select` auto-opens it, runs the item, and the menu closes.
    const ok = await agent.act({
      steps: [{ ref: 'Jordan Lee', action: 'select', args: ['Promote to admin'] }],
    });
    expect(ok.ok).toBe(true);
    expect(promoted).toHaveBeenCalledTimes(1);

    // Item with `data-agent-confirm` is intercepted before `onSelect` fires, and the auto-opened menu closes back.
    const blocked = await agent.act({
      steps: [{ ref: 'Jordan Lee', action: 'select', args: ['Remove member'] }],
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.error?.message).toContain('Needs a person: "Remove Jordan Lee"');
    expect(removed).not.toHaveBeenCalled();
    expect(blocked.open).toEqual([]);
  });
});
