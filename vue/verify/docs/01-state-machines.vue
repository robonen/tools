<!-- title: State machines & shrinking -->
<!-- order: 1 -->
<script setup lang="ts">
import { ref } from 'vue';
import type { ExplorationReport, MachineSpec, TraceStep, VerificationReport } from '../src';
import {
  disabledImmutabilityPost,
  exploreMachine,
  rovingTabstopLaw,
  VerificationError,
  verifyMachine,
} from '../src';

type BugMode = 'none' | 'wrap-disabled' | 'mutate-when-disabled';
type RunnerKind = 'random' | 'bfs';

interface VirtualRovingState {
  items: Array<{ id: string; disabled: boolean }>;
  activeIndex: number;
  groupDisabled: boolean;
}

const bugMode = ref<BugMode>('wrap-disabled');
const runnerKind = ref<RunnerKind>('random');
const running = ref(false);

interface RunOutcome {
  ok: boolean;
  summary: string;
  originalLen?: number;
  shrunkTrace?: TraceStep[];
  errorMessage?: string;
  stats?: {
    stepsOrEdges: number;
    invariantChecks: number;
    uniqueStates: number;
  };
}

const outcome = ref<RunOutcome | null>(null);

function buildSpec(bug: BugMode): MachineSpec<VirtualRovingState> {
  const nextEnabled = (s: VirtualRovingState, from: number, dir: 1 | -1): number => {
    const n = s.items.length;
    for (let step = 1; step <= n; step++) {
      const idx = (from + dir * step + n) % n;
      // Intentional bug 1: wrap-around forgets to skip disabled item when wrapping past last index
      if (bug === 'wrap-disabled' && from === n - 1 && dir === 1)
        return 0;
      if (!s.items[idx]!.disabled)
        return idx;
    }
    return from;
  };

  const disabledGuard = disabledImmutabilityPost<VirtualRovingState, number>(
    s => s.activeIndex,
    Object.is,
    'activeIndex',
  );

  return {
    name: 'roving-toolbar',
    setup: () => ({
      items: [
        { id: 'bold', disabled: false },
        { id: 'italic', disabled: false },
        { id: 'link', disabled: false },
      ],
      activeIndex: 0,
      groupDisabled: false,
    }),
    stateKey: s => `${s.activeIndex}|${s.groupDisabled ? 1 : 0}|${s.items.map(i => (i.disabled ? 1 : 0)).join('')}`,
    invariants: [
      rovingTabstopLaw({
        items: s => s.items.map((it, idx) => ({
          id: it.id,
          disabled: it.disabled,
          tabIndex: idx === s.activeIndex ? 0 : -1,
        })),
      }),
    ],
    transitions: [
      {
        name: 'arrow-right',
        guard: s => !s.groupDisabled,
        run(s) {
          s.activeIndex = nextEnabled(s, s.activeIndex, 1);
        },
      },
      {
        name: 'arrow-left',
        guard: s => !s.groupDisabled,
        run(s) {
          s.activeIndex = nextEnabled(s, s.activeIndex, -1);
        },
      },
      {
        name: 'end',
        guard: s => !s.groupDisabled,
        run(s) {
          for (let i = s.items.length - 1; i >= 0; i--) {
            if (!s.items[i]!.disabled) {
              s.activeIndex = i;
              return;
            }
          }
        },
      },
      {
        name: 'toggle-first-disabled',
        guard: s => !s.groupDisabled,
        run(s, ctx) {
          const next = !s.items[0]!.disabled;
          s.items[0]!.disabled = next;
          ctx.note(`bold.disabled=${next}`);
          if (next && s.activeIndex === 0)
            s.activeIndex = nextEnabled(s, 0, 1);
        },
      },
      {
        name: 'toggle-group-disabled',
        run(s, ctx) {
          s.groupDisabled = !s.groupDisabled;
          ctx.note(`groupDisabled=${s.groupDisabled}`);
        },
      },
      {
        name: 'press-while-disabled',
        guard: s => s.groupDisabled,
        snapshot: disabledGuard.snapshot,
        run(s) {
          // Intentional bug 2: forgets to check groupDisabled inside handler
          if (bug === 'mutate-when-disabled')
            s.activeIndex = (s.activeIndex + 1) % s.items.length;
        },
        post: disabledGuard.post,
      },
    ],
  };
}

async function runVerification() {
  running.value = true;
  try {
    const spec = buildSpec(bugMode.value);
    if (runnerKind.value === 'random') {
      const report: VerificationReport = await verifyMachine(spec, {
        seeds: 8,
        steps: 28,
        shrink: true,
      });
      outcome.value = {
        ok: true,
        summary: `Passed ${report.seedsRun} seeds × 28 steps (${report.totalSteps} transitions, 0 violations).`,
        stats: {
          stepsOrEdges: report.totalSteps,
          invariantChecks: report.invariantChecks,
          uniqueStates: report.uniqueStates,
        },
      };
    }
    else {
      const report: ExplorationReport = await exploreMachine(spec, {
        maxDepth: 6,
        maxStates: 120,
      });
      outcome.value = {
        ok: true,
        summary: `Exhaustive BFS explored ${report.statesExplored} reachable states and ${report.edgesExplored} edges (complete=${report.complete}).`,
        stats: {
          stepsOrEdges: report.edgesExplored,
          invariantChecks: report.invariantChecks,
          uniqueStates: report.statesExplored,
        },
      };
    }
  }
  catch (err) {
    if (err instanceof VerificationError) {
      const details = (err.details ?? {}) as {
        originalLength?: number;
        counterexample?: TraceStep[];
      };
      outcome.value = {
        ok: false,
        summary: err.code,
        originalLen: details.originalLength,
        shrunkTrace: details.counterexample ?? [],
        errorMessage: err.message.split('\n')[0] ?? err.message,
      };
    }
    else {
      outcome.value = {
        ok: false,
        summary: 'ERROR',
        errorMessage: err instanceof Error ? err.message : String(err),
      };
    }
  }
  finally {
    running.value = false;
  }
}

void runVerification();

const specAnatomyCode = `import type { MachineSpec } from '@robonen/vue-verify';
import {
  disabledImmutabilityPost,
  rovingTabstopLaw,
  verifyMachine,
} from '@robonen/vue-verify';

const immutableWhenDisabled = disabledImmutabilityPost(
  s => s.api.modelValue.value,
  Object.is,
  'modelValue',
);

const spec: MachineSpec<Harness> = {
  name: 'radio-group',
  setup: () => createRadioGroupHarness(['starter', 'pro', 'enterprise']),
  teardown: s => s.stop(),
  stateKey: s => \`\${s.api.modelValue.value}|\${s.disabled.value}\`,

  invariants: [
    rovingTabstopLaw({ items: s => s.snapshotItems() }),
  ],

  transitions: [
    {
      name: 'select-random',
      guard: s => !s.disabled.value,
      weight: 3,
      run(s, ctx) {
        const target = ctx.rng.pick(['starter', 'pro', 'enterprise']);
        ctx.note(\`value="\${target}"\`);
        s.select(target);
      },
      post(s) {
        return s.api.modelValue.value !== null || 'selection must not clear';
      },
    },
    {
      name: 'toggle-disabled',
      run(s, ctx) {
        s.disabled.value = !s.disabled.value;
        ctx.note(String(s.disabled.value));
      },
    },
    {
      name: 'click-when-disabled',
      guard: s => s.disabled.value,
      ...immutableWhenDisabled,
      run(s, ctx) {
        s.clickItem(ctx.rng.pick(['starter', 'pro', 'enterprise']));
      },
    },
  ],
};

const report = await verifyMachine(spec, { seeds: 12, steps: 45 });`;

const bfsCode = `import { exploreMachine } from '@robonen/vue-verify';

// Exhaustively branches over EVERY finite parameter from transition.params(state).
// forbidRng: true guarantees zero silent PRNG sampling during exhaustive BFS,
// while stateKey replay verification rejects lossy state abstractions.
const report = await exploreMachine(spec, {
  maxStates: 250,
  maxDepth: 6,
  forbidRng: true,
  requireAllTransitions: true,
});`;

const differentialCode = `import { verifyDifferential } from '@robonen/vue-verify';

// Drives an optimized implementation (e.g. O(log N) Fenwick-tree virtualizer)
// in lockstep against a trivial O(N) reference oracle, shrinking both the step
// trace and chosen parameters on any observable divergence:
await verifyDifferential(
  {
    name: 'virtual-list-vs-linear-oracle',
    setupSubject: () => createFenwickVirtualList(80),
    setupOracle: () => createLinearPrefixOracle(80),
    projectSubject: s => ({ totalSize: s.totalSize.value, window: s.visibleIndices() }),
    projectOracle: o => ({ totalSize: o.totalSize(), window: o.visibleIndices() }),
    commands: [
      {
        name: 'scroll',
        params: () => [0, 120, 480, 1600],
        runSubject: (s, offset) => s.scrollToOffset(offset),
        runOracle: (o, offset) => o.scrollToOffset(offset),
      },
      {
        name: 'resizeRow',
        runSubject: (s, { idx, h }) => s.measureIndex(idx, h),
        runOracle: (o, { idx, h }) => o.resize(idx, h),
        params: undefined,
      },
    ],
  },
  { seeds: 10, steps: 50 },
);`;
</script>

<template>
  <div class="docs-section">
    <div class="prose-docs">
      <h1>State machines &amp; shrinking</h1>
      <p class="text-lg text-fg-muted">
        Model interactive components as state machines with preconditions, relational
        postconditions, invariants, and automatic delta-debugging trace minimization.
      </p>
      <p>
        UI bugs rarely live in single actions — they hide in 3- or 4-step interactions such as
        <em>disable item 0 → focus last item → press ArrowRight → wrap onto disabled item 0</em>.
        Writing example-based tests for every permutation does not scale. Instead, you declare a
        <code>MachineSpec&lt;S&gt;</code> once and
        let <NuxtLink to="/verify/verify-machine"><code>verifyMachine</code></NuxtLink> or
        <NuxtLink to="/verify/explore-machine"><code>exploreMachine</code></NuxtLink> search the
        transition graph for you.
      </p>
    </div>

    <!-- Live interactive shrinker playground -->
    <div class="prose-docs">
      <h2>Live trace explorer &amp; shrinker</h2>
      <p>
        Pick a bug scenario and an exploration strategy below. Both modes execute the real
        <code>verifyMachine</code> / <code>exploreMachine</code> engines in your browser:
      </p>
    </div>

    <div class="demo-card flex flex-col gap-4 p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="demo-label">Model checker workbench</span>
        <div class="inline-flex rounded-lg border border-border bg-bg-inset p-0.5 font-mono text-xs">
          <button
            type="button"
            class="cursor-pointer rounded-md px-2.5 py-1 transition"
            :class="runnerKind === 'random' ? 'bg-bg-elevated font-semibold text-fg shadow-2xs' : 'text-fg-muted hover:text-fg'"
            @click="runnerKind = 'random'; runVerification()"
          >
            verifyMachine (PRNG + ddmin)
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-md px-2.5 py-1 transition"
            :class="runnerKind === 'bfs' ? 'bg-bg-elevated font-semibold text-fg shadow-2xs' : 'text-fg-muted hover:text-fg'"
            @click="runnerKind = 'bfs'; runVerification()"
          >
            exploreMachine (BFS)
          </button>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          :class="bugMode === 'wrap-disabled' ? 'demo-btn-primary text-xs' : 'demo-btn text-xs'"
          @click="bugMode = 'wrap-disabled'; runVerification()"
        >
          Bug: wrap lands on disabled
        </button>
        <button
          type="button"
          :class="bugMode === 'mutate-when-disabled' ? 'demo-btn-primary text-xs' : 'demo-btn text-xs'"
          @click="bugMode = 'mutate-when-disabled'; runVerification()"
        >
          Bug: disabled handler mutates state
        </button>
        <button
          type="button"
          :class="bugMode === 'none' ? 'demo-btn-primary text-xs' : 'demo-btn text-xs'"
          @click="bugMode = 'none'; runVerification()"
        >
          Fixed implementation (0 bugs)
        </button>
      </div>

      <div v-if="outcome" class="flex flex-col gap-3">
        <div
          class="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 font-mono text-xs"
          :class="outcome.ok
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'"
        >
          <span class="font-semibold">
            {{ outcome.ok ? '✓ VERIFIED' : `✗ ${outcome.summary}` }}
          </span>
          <span v-if="!outcome.ok && outcome.originalLen !== undefined && outcome.shrunkTrace">
            shrunk {{ outcome.originalLen }} steps → {{ outcome.shrunkTrace.length }} minimal steps
          </span>
          <span v-else-if="!outcome.ok && outcome.shrunkTrace">
            shortest BFS path: {{ outcome.shrunkTrace.length }} steps
          </span>
        </div>

        <template v-if="!outcome.ok">
          <p class="font-mono text-xs text-fg-muted">
            {{ outcome.errorMessage }}
          </p>
          <div class="rounded-lg border border-border bg-bg-inset p-3 font-mono text-xs">
            <div class="mb-1.5 text-[11px] uppercase tracking-wider text-fg-subtle">
              Minimal reproducible counterexample
            </div>
            <ol class="m-0 flex list-none flex-col gap-1 p-0">
              <li
                v-for="(step, idx) in outcome.shrunkTrace"
                :key="idx"
                class="flex items-center gap-2 text-fg"
              >
                <span class="w-5 text-fg-subtle">{{ idx + 1 }}.</span>
                <span class="font-semibold">{{ step.transition }}</span>
                <span v-if="step.detail" class="text-fg-muted">({{ step.detail }})</span>
              </li>
            </ol>
          </div>
        </template>

        <div v-else-if="outcome.stats" class="grid grid-cols-3 gap-2 font-mono text-xs">
          <div class="rounded-lg border border-border bg-bg-inset p-2.5 text-center">
            <div class="demo-stat text-lg">{{ outcome.stats.stepsOrEdges }}</div>
            <div class="text-[10px] uppercase text-fg-subtle">{{ runnerKind === 'random' ? 'transitions' : 'BFS edges' }}</div>
          </div>
          <div class="rounded-lg border border-border bg-bg-inset p-2.5 text-center">
            <div class="demo-stat text-lg">{{ outcome.stats.invariantChecks }}</div>
            <div class="text-[10px] uppercase text-fg-subtle">invariant checks</div>
          </div>
          <div class="rounded-lg border border-border bg-bg-inset p-2.5 text-center">
            <div class="demo-stat text-lg">{{ outcome.stats.uniqueStates }}</div>
            <div class="text-[10px] uppercase text-fg-subtle">unique states</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Anatomy of a MachineSpec -->
    <div class="prose-docs">
      <h2>Anatomy of a MachineSpec</h2>
      <p>
        Every <code>MachineSpec&lt;S&gt;</code>
        separates <strong>what must always hold</strong> (invariants) from <strong>how individual
          actions behave</strong> (transitions):
      </p>
      <ul>
        <li>
          <strong><code>setup()</code> &amp; <code>teardown(state)</code></strong> — create a fresh,
          isolated harness before each seed (or BFS branch) and dispose DOM nodes / effect scopes in
          <code>finally</code>.
        </li>
        <li>
          <strong><code>invariants</code></strong> — checked on the initial state and after every
          transition. Return <code>true</code> / <code>undefined</code> to pass, or a descriptive
          reason string (e.g. <code>"disabled item holds tabIndex=0"</code>) to fail.
        </li>
        <li>
          <strong><code>transitions</code></strong> — weighted actions with an optional
          <code>guard(state)</code> precondition, <code>snapshot(state)</code> pre-state capture,
          <code>run(state, ctx)</code> execution, and <code>post(state, before, result)</code>
          relational postcondition.
        </li>
        <li>
          <strong><code>ctx.rng</code> &amp; <code>ctx.note(detail)</code></strong> — each step gets
          its own deterministic Mulberry32 sub-PRNG (<NuxtLink to="/verify/create-prng"><code>createPrng</code></NuxtLink>)
          so sub-choices survive trace shrinking! Call <code>ctx.note(...)</code> to print chosen
          parameters in counterexample traces.
        </li>
      </ul>
    </div>
    <DocsCode :code="specAnatomyCode" lang="ts" />

    <!-- How shrinking works -->
    <div class="prose-docs">
      <h2>Three-phase trace &amp; parameter shrinking</h2>
      <p>
        When <code>verifyMachine</code> (or <code>verifyDifferential</code>) hits an invariant,
        postcondition, oracle divergence, or fanout failure at step 37 of seed 5, dumping a 37-step
        log is hard to debug. With <code>shrink: true</code> (enabled by default), the engine
        replays candidate subsequences from scratch in three phases:
      </p>
      <ol>
        <li>
          <strong>Phase 1 (<code>ddmin</code> chunk deletion)</strong> — binary-splits the trace and
          drops chunks in <code>O(log n)</code> replays while preserving the exact failure signature
          (same error code and failing invariant/transition name) and respecting every
          <code>guard</code> along the way.
        </li>
        <li>
          <strong>Phase 2 (1-step fixed-point elimination)</strong> — greedily strips individual
          remaining steps from back to front until removing any single step no longer reproduces the
          bug.
        </li>
        <li>
          <strong>Phase 3 (parameter &amp; PRNG draw minimization)</strong> — minimizes explicit
          <code>transition.params(state)</code> choices toward earlier/smaller candidates and
          shrinks recorded <code>ctx.rng</code> draws toward <code>0</code> so counterexamples pick
          <code>index 0</code> instead of <code>index 47</code>.
        </li>
      </ol>
      <p>
        Equally important are the <strong>anti-vacuity gate</strong>
        (<code>requireAllTransitions: true</code> by default, catching dead guards via
        <code>VACUOUS_SPEC</code>) and <strong>replay determinism checks</strong>: during BFS,
        <code>exploreMachine</code> branches over every value returned by
        <code>transition.params(state)</code>, supports <code>forbidRng: true</code> to reject
        accidental random sampling, and fails with <code>NONDETERMINISTIC_REPLAY</code> if replaying
        a prefix lands on a different <code>stateKey</code>.
      </p>
    </div>

    <!-- Randomized vs Exhaustive BFS -->
    <div class="prose-docs">
      <h2>When to choose verifyMachine vs exploreMachine</h2>
      <table>
        <thead>
          <tr>
            <th>Engine</th>
            <th>Strategy</th>
            <th>Best suited for</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>verifyMachine</code></td>
            <td>Multi-seed weighted PRNG walks + <code>ddmin</code> shrinking</td>
            <td>Large or parameterized state spaces (lists, sliders, calendars, virtualized views, combinations of props)</td>
          </tr>
          <tr>
            <td><code>exploreMachine</code></td>
            <td>Exhaustive bounded Breadth-First Search deduplicated by <code>stateKey</code></td>
            <td>Compact finite-state controllers (dialog open/close/escape, toggle/checkbox/switch tri-states, popover focus cycles)</td>
          </tr>
        </tbody>
      </table>
    </div>
    <DocsCode :code="bfsCode" lang="ts" />

    <!-- Differential / Reference-Oracle Verification -->
    <div class="prose-docs">
      <h2>Lockstep differential verification (<code>verifyDifferential</code>)</h2>
      <p>
        Complex data structures — Fenwick-tree virtualizers, CRDT sequence indices, incremental
        filters — are easiest to prove correct by running them in lockstep against a trivial
        <code>O(N)</code> reference model.
        <NuxtLink to="/verify/verify-differential"><code>verifyDifferential</code></NuxtLink>
        applies the same command and parameter stream to both subject and oracle, compares their
        projected snapshots after every step, and runs full 3-phase shrinking on divergence:
      </p>
    </div>
    <DocsCode :code="differentialCode" lang="ts" />
  </div>
</template>
