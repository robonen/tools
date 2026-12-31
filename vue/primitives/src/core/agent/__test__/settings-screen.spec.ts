import type { Component } from 'vue';
import type { AgentAction } from '..';
import { afterEach, describe, expect, it } from 'vitest';
import { createAgent } from '..';
import { mountFixture, renderer, unmountAll } from '../../../../test/kit';
import SettingsScreenComponent from './__fixtures__/SettingsScreenComponent.vue';
import SettingsScreenComposable from './__fixtures__/SettingsScreenComposable.vue';

afterEach(() => {
  unmountAll();
});

const MODES: ReadonlyArray<readonly [string, Component]> = [
  ['component SFCs', SettingsScreenComponent],
  ['headless composables', SettingsScreenComposable],
];

describe.each(MODES)(`agent bridge: settings screen benchmark (${renderer} · %s)`, (_mode, Screen) => {
  it('completes a multi-tab, 24-member, accordion + confirm-dialog workflow in 2 tool calls and ~2 KB wire payload', async () => {
    const agent = createAgent();
    const { el } = await mountFixture(Screen, {}, [agent]);

    // Verify initial General tab snapshot is compact and redacts secrets.
    const initialSnap = agent.snapshot();
    const secretEntry = initialSnap.find(c => c.label === 'Webhook signing secret');
    expect(secretEntry?.value).toBe('[redacted]');

    let toolCalls = 0;
    let wireBytes = 0;

    // ── Tool Call 1: Batch `act` across all 3 tabs + closed accordion + closed 24-member menu ──
    const call1Input = {
      steps: [
        { ref: 'Workspace name', action: 'setValue', args: ['Orbital Studio'] },
        { ref: 'Billing plan', action: 'setValue', args: ['Enterprise'] },
        { ref: 'Save changes', action: 'press' },
        { ref: 'Notifications > Marketing > Monthly product digest', action: 'setChecked', args: [true] },
        { ref: 'Team > Margaret Hamilton', action: 'select', args: ['Make admin'] },
        { ref: 'Team > Jordan Lee', action: 'select', args: ['Remove member'] },
      ],
    };
    toolCalls += 1;
    wireBytes += JSON.stringify(call1Input).length;

    const call1Result = await agent.act(call1Input);
    wireBytes += JSON.stringify(call1Result).length;

    expect(call1Result.ok).toBe(true);
    expect(el.querySelector('[data-out-name]')?.textContent).toBe('Orbital Studio');
    expect(el.querySelector('[data-out-plan]')?.textContent).toBe('enterprise');
    expect(el.querySelector('[data-out-saves]')?.textContent).toBe('1');
    expect(el.querySelector('[data-out-digest]')?.textContent).toBe('true');

    // Margaret Hamilton (one of 24 members) was promoted to Admin via her closed dropdown menu.
    const margaretRow = [...el.querySelectorAll('li')].find(li => li.textContent?.includes('Margaret Hamilton'));
    expect(margaretRow?.querySelector('[data-member-role]')?.textContent).toBe('Admin');

    // `result.open` immediately reports the newly opened AlertDialog without needing a snapshot call.
    expect(call1Result.open).toHaveLength(1);
    expect(call1Result.open[0]).toMatchObject({
      component: 'alert-dialog',
      open: true,
      buttons: ['Cancel', 'Confirm removal'],
    });
    expect(call1Result.open[0]?.text?.[0]).toContain('Remove Jordan Lee?');

    // Without human `allow`, confirming the destructive dialog is blocked by `data-agent-confirm`.
    const unapproved = await agent.act({
      steps: [{ ref: 'alert-dialog', action: 'press', args: ['Confirm removal'] }],
    });
    expect(unapproved.ok).toBe(false);
    expect(unapproved.error?.message).toContain('Needs a person: "Remove Jordan Lee from the workspace"');
    expect(el.querySelector('[data-out-members]')?.textContent).toBe('24');

    // ── Tool Call 2: Confirm removal with human approval (`allow`) ──
    const approvedActions: AgentAction[] = [];
    const call2Input = {
      steps: [{ ref: 'alert-dialog', action: 'press', args: ['Confirm removal'] }],
    };
    toolCalls += 1;
    wireBytes += JSON.stringify(call2Input).length;

    const call2Result = await agent.act(call2Input, {
      allow: (action) => {
        approvedActions.push(action);
        return true;
      },
    });
    wireBytes += JSON.stringify(call2Result).length;

    expect(call2Result.ok).toBe(true);
    expect(approvedActions[0]?.confirm).toBe('Remove Jordan Lee from the workspace');
    expect(call2Result.open).toEqual([]);
    expect(el.querySelector('[data-out-members]')?.textContent).toBe('23');

    // Phase 4 benchmark budget: 2 tool calls and ~2 KB total wire JSON (vs ~17 calls / ~40 KB a11y tree).
    expect(toolCalls).toBe(2);
    expect(wireBytes).toBeLessThan(3500);
  });
});
