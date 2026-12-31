// Test kit for the component standard (NEXT_PLAN.md §9), browser side.
// Logic tests import `runComposable` from './composable' (Node), benchmarks
// `benchComponent` from './bench' (`bench` exists only in `vitest bench`).
export { axeViolations } from './a11y';
export { globalListenerBalance } from './leaks';
export { hydrateFixture, mountFixture, mountFixtureNow, type Mounted, renderer, settle, unmountAll } from './mount';
export { expectFanoutBudget, expectNoTrackLeak, expectStableRef, measureFanout, measureReactivity, type FanoutResult, type ReadableRef, type StabilityResult } from './reactivity';
export { type ComponentSpec, defineComponentSpec, runComponentSpec, type Scenario, type SpecContext, type Usage } from './spec';
