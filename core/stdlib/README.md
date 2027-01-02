# @robonen/stdlib

Standard library of platform-independent utilities for TypeScript.

## Install

```bash
pnpm install @robonen/stdlib
```

## Modules

| Module          | Utilities                                                                          |
| --------------- | ---------------------------------------------------------------------------------- |
| **arrays**      | `cluster`, `first`, `groupBy`, `last`, `partition`, `range`, `rotate`, `sum`, `toArray`, `unique`, `zip` |
| **async**       | `pool`, `retry`, `sleep`, `timeout`, `tryIt`                                        |
| **bits**        | `flagsGenerator`, `and`, `or`, `not`, `has`, `is`, `unset`, `toggle`, `BitVector`  |
| **collections** | `get`, `set`                                                                       |
| **functions**   | `compose`, `debounce`, `memoize`, `once`, `pipe`, `throttle`                        |
| **math**        | `clamp`, `decimalPlaces`, `isPointInPolygon`, `lerp`, `remap`, `round`, `roundToStep` + BigInt variants; `Point`, `Polygon`; filters (`arithmeticAverage`, `StretchedArithmeticAverageFilter`, `RollingAverageFilter`, `ExponentialRollingAverageFilter`, `AdaptiveExponentialRollingAverageFilter`, `MedianFilter`, `SimpleKalmanFilter`, `AlphaBetaFilter`, `leastSquares`) |
| **objects**     | `omit`, `pick`                                                                     |
| **patterns**    | `Command`, `PubSub`, `StateMachine`                                                 |
| **structs**     | `BinaryHeap`, `CircularBuffer`, `Deque`, `FenwickTree`, `LinkedList`, `LRUCache`, `PriorityQueue`, `Queue`, `Stack` |
| **sync**        | `Mutex`, `Semaphore`, `SyncMutex`                                                  |
| **text**        | `camelCase`, `capitalize`, `compileTemplate`, `escapeRegExp`, `findTypeaheadMatch`, `kebabCase`, `levenshteinDistance`, `pascalCase`, `snakeCase`, `templateObject`, `trigramDistance`, `words` |
| **types**       | JS & TS type utilities                                                             |
| **utils**       | `timestamp`, `noop`                                                                |

## Usage

```ts
import { first, sleep, clamp } from '@robonen/stdlib';
```