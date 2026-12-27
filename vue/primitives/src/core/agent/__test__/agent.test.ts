import type { Agent, AgentAction, ObservedChange } from '..';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { AgentPlugin, agentTools, createAgent, registerTools, useAgent } from '..';
import { TestDialog, TestField, TestSelect, TestSwitch } from './fixtures';

const roles = [
  { value: 'viewer', label: 'Viewer' },
  { value: 'editor', label: 'Editor' },
  { value: 'admin', label: 'Admin' },
];

let cleanup: Array<() => void> = [];

function mountWith(agent: Agent | null, render: () => unknown) {
  const wrapper = mount(defineComponent({ setup: () => render }), {
    attachTo: document.body,
    global: { plugins: agent ? [agent] : [] },
  });
  cleanup.push(() => wrapper.unmount());
  return wrapper;
}

afterEach(() => {
  cleanup.forEach(fn => fn());
  cleanup = [];
  document.body.innerHTML = '';
});

describe('agent bridge: snapshot', () => {
  it('lists components and native fields in document order with labels and state', () => {
    const agent = createAgent();
    mountWith(agent, () => [
      h(TestField, { label: 'Display name' }),
      h(TestSwitch, { label: 'Dark mode', defaultChecked: true }),
      h(TestSelect, { label: 'Role', items: roles, defaultValue: 'viewer' }),
      h('button', 'Save'),
    ]);

    const snap = agent.snapshot();
    expect(snap.map(c => [c.component, c.label])).toEqual([
      ['textbox', 'Display name'],
      ['switch', 'Dark mode'],
      ['select', 'Role'],
      ['button', 'Save'],
    ]);
    expect(snap[1]).toMatchObject({ checked: true, actions: ['setChecked'] });
    expect(snap[2]).toMatchObject({ value: 'viewer', items: [{ value: 'viewer', label: 'Viewer' }, { value: 'editor', label: 'Editor' }, { value: 'admin', label: 'Admin' }] });
    expect(snap.every(c => /^c\d+$/.test(c.ref))).toBe(true);
  });

  it('keeps refs stable between snapshots', () => {
    const agent = createAgent();
    mountWith(agent, () => [h(TestSwitch, { label: 'A' }), h('button', 'Go')]);
    expect(agent.snapshot().map(c => c.ref)).toEqual(agent.snapshot().map(c => c.ref));
  });

  it('registers nothing when no agent is installed', () => {
    const agent = createAgent();
    mountWith(null, () => [h(TestSwitch, { label: 'Lonely' })]);
    // The switch renders a native button, but it is not described as a switch.
    expect(agent.snapshot().map(c => c.component)).toEqual(['button']);
  });

  it('honours data-agent-hidden and redacts secrets', () => {
    const agent = createAgent();
    mountWith(agent, () => [
      h('div', { 'data-agent-hidden': '' }, [h(TestSwitch, { label: 'Internal' })]),
      h(TestField, { label: 'Password', type: 'password' }),
      h('div', { 'data-agent-secret': '' }, [h(TestField, { label: 'Card' })]),
    ]);

    const inputs = document.querySelectorAll('input');
    inputs[0]!.value = 'hunter2';
    const snap = agent.snapshot();
    expect(snap.map(c => c.label)).toEqual(['Password', 'Card']);
    expect(snap[0]!.value).toBe('[redacted]');
    expect(snap[1]!.value).toBe('');
  });

  it('marks disabled components and those behind a modal, with no actions', () => {
    const agent = createAgent();
    mountWith(agent, () => [
      h(TestSwitch, { label: 'Locked', disabled: true }),
      h('div', { 'aria-hidden': 'true' }, [h(TestSwitch, { label: 'Behind' })]),
    ]);
    expect(agent.snapshot().map(c => [c.label, c.disabled, c.actions])).toEqual([
      ['Locked', true, []],
      ['Behind', true, []],
    ]);
  });

  it('adds the section only where labels repeat', () => {
    const agent = createAgent();
    mountWith(agent, () => [
      h('fieldset', [h('legend', 'Notifications'), h(TestSwitch, { label: 'Email' })]),
      h('fieldset', [h('legend', 'Marketing'), h(TestSwitch, { label: 'Email' })]),
      h('fieldset', [h('legend', 'Other'), h(TestSwitch, { label: 'SMS' })]),
    ]);
    expect(agent.snapshot().map(c => [c.label, c.section])).toEqual([
      ['Email', 'Notifications'],
      ['Email', 'Marketing'],
      ['SMS', undefined],
    ]);
  });

  it('shows few items inline and the count of many', () => {
    const agent = createAgent();
    const many = Array.from({ length: 60 }, (_, i) => ({ value: i, label: `Item ${i}` }));
    mountWith(agent, () => [h(TestSelect, { label: 'Country', items: many, defaultValue: 0 })]);
    const [country] = agent.snapshot();
    expect(country!.items).toBeUndefined();
    expect(country!.more).toBe(60);
  });
});

describe('agent bridge: act', () => {
  it('drives components through their model, tagged as the agent', async () => {
    const changed = vi.fn();
    const agent = createAgent();
    mountWith(agent, () => [h(TestSwitch, { label: 'Dark mode', onChanged: changed })]);

    const result = await agent.act({ steps: [{ ref: 'Dark mode', action: 'setChecked', args: [true] }] });

    expect(result.ok).toBe(true);
    expect(changed).toHaveBeenCalledWith(true, expect.objectContaining({ source: 'agent' }));
    expect(document.querySelector('[role=switch]')!.getAttribute('aria-checked')).toBe('true');
    expect(result.steps[0]!.changes).toEqual([{ component: 'switch', label: 'Dark mode', key: 'checked', value: true }]);
    expect(result.values).toEqual({ 'Dark mode': true });
  });

  it('types into native fields so v-model hears it', async () => {
    const agent = createAgent();
    const wrapper = mountWith(agent, () => [h(TestField, { label: 'Display name' })]);
    const result = await agent.act({ steps: [{ ref: 'Display name', action: 'setValue', args: ['Acme'] }] });
    expect(result.ok).toBe(true);
    expect((wrapper.findComponent(TestField).vm as unknown as { value: string }).value).toBe('Acme');
  });

  it('takes an item label for setValue', async () => {
    const agent = createAgent();
    mountWith(agent, () => [h(TestSelect, { label: 'Role', items: roles, defaultValue: 'viewer' })]);
    const result = await agent.act({ steps: [{ ref: 'Role', action: 'setValue', args: ['Admin'] }] });
    expect(result.ok).toBe(true);
    expect(document.querySelector('[role=combobox]')!.getAttribute('data-value')).toBe('admin');

    const bad = await agent.act({ steps: [{ ref: 'Role', action: 'setValue', args: ['Owner'] }] });
    expect(bad.error?.message).toMatch(/no item "Owner"/);
  });

  it('runs steps in order and stops at the first failure, keeping what was done', async () => {
    const agent = createAgent();
    mountWith(agent, () => [h(TestSwitch, { label: 'A' }), h(TestSwitch, { label: 'B' })]);
    const result = await agent.act({
      steps: [
        { ref: 'A', action: 'setChecked', args: [true] },
        { ref: 'Nope', action: 'setChecked', args: [true] },
        { ref: 'B', action: 'setChecked', args: [true] },
      ],
    });
    expect(result.ok).toBe(false);
    expect(result.error!.step).toBe(1);
    expect(result.error!.message).toMatch(/Nothing named "Nope"\. On the page: [^\n\rA\u2028\u2029]*A.*B/);
    expect(result.values).toEqual({ A: true, B: false });
  });

  it('resolves repeated labels by section path and reports ambiguity', async () => {
    const agent = createAgent();
    mountWith(agent, () => [
      h('fieldset', [h('legend', 'Notifications'), h(TestSwitch, { label: 'Email' })]),
      h('fieldset', [h('legend', 'Marketing'), h(TestSwitch, { label: 'Email' })]),
    ]);

    const ambiguous = await agent.act({ steps: [{ ref: 'Email', action: 'setChecked', args: [true] }] });
    expect(ambiguous.error!.message).toMatch(/matches 2 components/);

    const result = await agent.act({ steps: [{ ref: 'Marketing > Email', action: 'setChecked', args: [true] }] });
    expect(result.ok).toBe(true);
    expect([...document.querySelectorAll('[role=switch]')].map(el => el.getAttribute('aria-checked'))).toEqual(['false', 'true']);
  });

  it('finds a component by its row text and presses a button inside a dialog', async () => {
    const removed = vi.fn();
    const agent = createAgent();
    mountWith(agent, () => [
      h('ul', [
        h('li', ['Jane Doe ', h(TestSwitch, { label: 'Active' })]),
        h('li', ['John Roe ', h(TestSwitch, { label: 'Active' })]),
      ]),
      h(TestDialog, { label: 'Remove member' }, () => [h('p', 'This cannot be undone.'), h('button', 'Cancel'), h('button', { onClick: removed }, 'Remove')]),
    ]);

    const snap = agent.snapshot();
    expect(snap.find(c => c.component === 'dialog')).toMatchObject({ buttons: ['Cancel', 'Remove'], text: ['This cannot be undone.'], actions: ['press'] });
    // The dialog's buttons are its own, not separate entries.
    expect(snap.filter(c => c.component === 'button')).toEqual([]);

    const result = await agent.act({
      steps: [
        { ref: 'Jane Doe', action: 'setChecked', args: [true] },
        { ref: 'dialog', action: 'press', args: ['Remove'] },
      ],
    });
    expect(result.ok).toBe(true);
    expect(removed).toHaveBeenCalledTimes(1);
    expect([...document.querySelectorAll('[role=switch]')].map(el => el.getAttribute('aria-checked'))).toEqual(['true', 'false']);
  });

  it('needs a person for data-agent-confirm, and asks allow when it is there', async () => {
    const deleted = vi.fn();
    const page = () => [h('button', { 'data-agent-confirm': 'Deletes the project for everyone.', onClick: deleted }, 'Delete project')];

    const strict = createAgent();
    mountWith(strict, page);
    const refused = await strict.act({ steps: [{ ref: 'Delete project', action: 'press' }] });
    expect(refused.error!.message).toBe('Needs a person: "Deletes the project for everyone.". Ask them to do it themselves.');
    expect(deleted).not.toHaveBeenCalled();
    cleanup.forEach(fn => fn());
    cleanup = [];

    const seen: AgentAction[] = [];
    const approving = createAgent({ allow: (action) => {
      seen.push(action);
      return true;
    } });
    mountWith(approving, page);
    expect((await approving.act({ steps: [{ ref: 'Delete project', action: 'press' }] })).ok).toBe(true);
    expect(deleted).toHaveBeenCalledTimes(1);
    expect(seen[0]).toMatchObject({ component: 'button', label: 'Delete project', action: 'press', confirm: 'Deletes the project for everyone.' });
  });

  it('fails a step allow refuses, and one a disabled component would take', async () => {
    const agent = createAgent({ allow: action => action.label !== 'Forbidden' });
    mountWith(agent, () => [h(TestSwitch, { label: 'Forbidden' }), h(TestSwitch, { label: 'Locked', disabled: true })]);
    expect((await agent.act({ steps: [{ ref: 'Forbidden', action: 'setChecked', args: [true] }] })).error!.message).toMatch(/refused/);
    expect((await agent.act({ steps: [{ ref: 'Locked', action: 'setChecked', args: [true] }] })).error!.message).toMatch(/disabled/);
  });

  it('fails a change the model vetoes', async () => {
    const agent = createAgent();
    mountWith(agent, () => [h(TestSwitch, { label: 'Guarded', veto: true })]);
    const result = await agent.act({ steps: [{ ref: 'Guarded', action: 'setChecked', args: [true] }] });
    expect(result.error!.message).toMatch(/didn't change/);
  });

  it('expect checks state, item labels and row text without changing anything', async () => {
    const agent = createAgent();
    mountWith(agent, () => [
      h(TestSelect, { label: 'Role', items: roles, defaultValue: 'editor' }),
      h('ul', [h('li', ['Jane Doe ', h(TestSwitch, { label: 'Active', defaultChecked: true })])]),
    ]);
    const ok = await agent.act({
      steps: [
        { ref: 'Role', action: 'expect', args: ['Editor'] },
        { ref: 'Role', action: 'expect', args: ['editor'] },
        { ref: 'Active', action: 'expect', args: [true] },
        { ref: 'Active', action: 'expect', args: ['Jane'] },
      ],
    });
    expect(ok.ok).toBe(true);
    expect((await agent.act({ steps: [{ ref: 'Role', action: 'expect', args: ['Admin'] }] })).error!.message).toMatch(/not "Admin"/);
  });

  it('reports components that appeared while the steps ran', async () => {
    const agent = createAgent();
    const open = ref(false);
    mountWith(agent, () => [
      h('button', { onClick: () => { open.value = true; } }, 'Invite'),
      open.value ? h(TestDialog, { label: 'Invite member' }, () => [h('button', 'Send')]) : null,
    ]);
    const result = await agent.act({ steps: [{ ref: 'Invite', action: 'press' }] });
    expect(result.appeared.map(c => [c.component, c.label])).toEqual([['dialog', 'Invite member']]);
  });

  it('rejects malformed input', async () => {
    const agent = createAgent();
    expect((await agent.act({} as never)).error!.message).toMatch(/takes \{ "steps"/);
    expect((await agent.act({ steps: [{ ref: 1 } as never] })).error!.message).toMatch(/A step is/);
  });
});

describe('agent bridge: off-page components', () => {
  it('keeps a component that left with its state, and its ref when it comes back', async () => {
    const agent = createAgent();
    const shown = ref(true);
    mountWith(agent, () => [shown.value ? h(TestSwitch, { label: 'Beta', defaultChecked: true }) : null]);

    const ref1 = agent.snapshot()[0]!.ref;
    shown.value = false;
    await nextTick();
    expect(agent.snapshot()).toEqual([{ ref: ref1, component: 'switch', label: 'Beta', checked: true, offPage: true, actions: [] }]);

    const result = await agent.act({ steps: [{ ref: 'Beta', action: 'setChecked', args: [false] }] });
    expect(result.error!.message).toMatch(/not on the page now/);

    shown.value = true;
    await nextTick();
    expect(agent.snapshot().map(c => [c.ref, c.offPage])).toEqual([[ref1, undefined]]);
  });
});

describe('agent bridge: query', () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ value: `c${i}`, label: `Country ${i}` }));

  it('finds components and items by whole words', async () => {
    const agent = createAgent();
    mountWith(agent, () => [
      h('ul', [h('li', ['Jane Doe ', h(TestSwitch, { label: 'Active' })])]),
      h(TestSelect, { label: 'Role', items: roles, defaultValue: 'viewer' }),
    ]);
    expect((await agent.query({ text: 'jane' })) as unknown[]).toHaveLength(1);
    expect((await agent.query({ text: 'Jan' })) as unknown[]).toHaveLength(0);
    const [role] = await agent.query({ text: 'admin' }) as Array<{ items: unknown[] }>;
    expect(role!.items).toEqual([{ value: 'admin', label: 'Admin' }]);
    expect((await agent.query({ kind: 'select' }) as Array<{ label: string }>).map(c => c.label)).toEqual(['Role']);
  });

  it('pages through a list with within and from', async () => {
    const agent = createAgent();
    mountWith(agent, () => [h(TestSelect, { label: 'Country', items: many, defaultValue: 'c0' })]);
    const [first] = await agent.query({ within: 'Country' }) as Array<{ items: Array<{ label: string }>; more: number }>;
    expect(first!.items).toHaveLength(50);
    expect(first!.more).toBe(10);
    const [second] = await agent.query({ within: 'Country', from: 50 }) as Array<{ items: Array<{ label: string }>; more: number }>;
    expect(second!.items.map(i => i.label)).toEqual(many.slice(50).map(i => i.label));
    expect(second!.more).toBe(0);
    expect(await agent.query({ within: 'Nowhere' })).toEqual({ error: expect.stringMatching(/Nothing named/) });
  });
});

describe('agent bridge: subscribe', () => {
  it('reports changes with who made them', async () => {
    const agent = createAgent();
    mountWith(agent, () => [h(TestSwitch, { label: 'Wifi' })]);
    const changes: ObservedChange[] = [];
    const stop = agent.subscribe(change => changes.push(change));

    await agent.act({ steps: [{ ref: 'Wifi', action: 'setChecked', args: [true] }] });

    const button = document.querySelector('[role=switch]') as HTMLButtonElement;
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
    button.click();
    await nextTick();

    button.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ' ' }));
    button.click();
    await nextTick();

    stop();
    button.click();
    await nextTick();

    expect(changes.map(c => [c.label, c.key, c.value, c.source])).toEqual([
      ['Wifi', 'checked', true, 'agent'],
      ['Wifi', 'checked', false, 'mouse'],
      ['Wifi', 'checked', true, 'keyboard'],
    ]);
  });
});

describe('agent bridge: plugin, tools and WebMCP', () => {
  it('installs with AgentPlugin and exposes the agent through useAgent', () => {
    let seen: Agent | null = null;
    const Probe = defineComponent({
      setup() {
        seen = useAgent();
        return () => h(TestSwitch, { label: 'Probe' });
      },
    });
    const wrapper = mount(Probe, { attachTo: document.body, global: { plugins: [[AgentPlugin, {}]] } });
    cleanup.push(() => wrapper.unmount());
    expect(seen!.snapshot().map(c => c.label)).toEqual(['Probe']);
  });

  it('describes the three tools', () => {
    expect(agentTools.map(t => t.name)).toEqual(['act', 'query', 'snapshot']);
    expect(agentTools[0]!.inputSchema).toMatchObject({ required: ['steps'] });
  });

  it('registers the tools with WebMCP, every act passing its allow', async () => {
    const registered = new Map<string, { execute: (input: unknown) => unknown }>();
    const unregister = vi.fn();
    (document as { modelContext?: unknown }).modelContext = {
      registerTool: (tool: { name: string; execute: (input: unknown) => unknown }) => {
        registered.set(tool.name, tool);
        return { unregister };
      },
    };

    const agent = createAgent();
    mountWith(agent, () => [h(TestSwitch, { label: 'Lights' })]);
    const allow = vi.fn(() => false);
    const stop = registerTools(agent, { allow });

    expect([...registered.keys()]).toEqual(['act', 'query', 'snapshot']);
    const result = await registered.get('act')!.execute({ steps: [{ ref: 'Lights', action: 'setChecked', args: [true] }] }) as { ok: boolean };
    expect(result.ok).toBe(false);
    expect(allow).toHaveBeenCalledTimes(1);

    stop();
    expect(unregister).toHaveBeenCalledTimes(3);
    delete (document as { modelContext?: unknown }).modelContext;
  });

  it('requires an allow for WebMCP', () => {
    expect(() => registerTools(createAgent(), {} as never)).toThrow(/needs an `allow`/);
  });
});
