export type { FanoutResult, StabilityResult } from '@robonen/vue-verify';
export {
  expectFanoutBudget,
  expectNoTrackLeak,
  expectReactiveChange,
  expectStableRef,
  measureFanout,
  measureReactivity,
} from '@robonen/vue-verify';

export interface ReadableRef<T = unknown> {
  readonly value: T;
}
