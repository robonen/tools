# `@robonen/vue-verify`

Formal logic model-checker, invariant law library, and reactivity verification framework for Vue 3.5+ and Vue 3.6 Vapor.

## Capabilities

1. **Reactivity Verification (`reactivity.ts`)**
   - `expectStableRef` / `expectStableRefAsync` — proves `Object.is` identity invariance AND `0` downstream watcher triggers across a mutation.
   - `expectReactiveChange` / `expectReactiveChangeAsync` — positive-control companion proving a mutation genuinely wakes downstream subscribers (catches silently vacuous tests).
   - `expectFanoutBudget` / `expectFanoutBudgetAsync` — proves `O(k)` locality across an `N`-item reactive collection (`<= k` changed & triggered items, `0` triggers on the other `N - k`).
   - `expectNoTrackLeak` — verifies an outer `computed` does not accidentally track a forbidden reactive target.
   - `countTriggers` — lightweight synchronous trigger counter for component probes.

2. **Formal State-Machine Model Checker (`model.ts`)**
   - `verifyMachine(spec, opts)` — deterministic multi-seed randomized exploration enforcing:
     - Global state `invariants` before and after every step
     - Preconditions (`guard`) and relational postconditions (`snapshot` + `post`)
     - Per-transition `O(k)` reactivity `fanout` budgets
     - **Delta-debugging trace shrinker** minimizing counterexamples to shortest failing traces
     - **Anti-vacuity gate** (`requireAllTransitions: true`) catching dead/unreachable transitions
   - `exploreMachine(spec, opts)` — exhaustive bounded BFS small-scope model checker that guarantees shortest counterexamples.

3. **Reusable UI, ARIA & Composable Law Library (`laws.ts`)**
   - `rovingTabstopLaw`, `selectionCardinalityLaw`, `ariaIdRefLaw`, `disclosureConsistencyLaw`, `rangeOrderLaw`, `disabledImmutabilityPost`
   - `extractDomItems`, `extractDomAriaGraph` (works identically in VDOM and Vue 3.6 Vapor)
   - `verifyObserverContract`, `verifyDerivedArrayContract`

4. **Zero-DOM Composable Runner & Listener Leak Detector (`composable.ts`, `leaks.ts`)**
   - `runComposable` — runs composables inside a real Vue component instance without jsdom/browser.
   - `globalListenerBalance` / `expectZeroListenerLeak` — detects uncleaned listeners on `window` / `document` / `document.body`.
