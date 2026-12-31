import { clamp, round, sum } from '@robonen/stdlib';

export interface PanelConstraints {
  defaultSize?: number;
  minSize: number;
  maxSize: number;
  collapsible: boolean;
  collapsedSize: number;
}

const EPSILON = 0.01;

function effectiveMin(panel: PanelConstraints): number {
  return panel.collapsible ? Math.min(panel.collapsedSize, panel.minSize) : panel.minSize;
}

function clampPanelSize(size: number, panel: PanelConstraints): number {
  if (panel.collapsible && size <= panel.collapsedSize + EPSILON)
    return panel.collapsedSize;
  return clamp(size, effectiveMin(panel), panel.maxSize);
}

/**
 * Normalizes a panel layout array so all entries respect panel constraints and
 * sum to exactly `100` (rounded to 2 decimal places).
 */
export function computeInitialLayout(
  panels: readonly PanelConstraints[],
  explicit?: readonly number[],
): number[] {
  const count = panels.length;
  if (count === 0)
    return [];
  if (count === 1)
    return [100];

  if (explicit && explicit.length === count) {
    const sum = explicit.reduce((acc, n) => acc + (Number.isFinite(n) ? n : 0), 0);
    const scale = sum > 0 ? 100 / sum : 0;
    const raw = panels.map((panel, i) => {
      const v = scale > 0 ? (explicit[i] ?? 0) * scale : 100 / count;
      return clampPanelSize(v, panel);
    });
    return balanceToHundred(raw, panels);
  }

  let assignedTotal = 0;
  let unspecifiedCount = 0;
  const sizes = panels.map((panel) => {
    if (panel.defaultSize !== undefined && Number.isFinite(panel.defaultSize)) {
      const clamped = clampPanelSize(panel.defaultSize, panel);
      assignedTotal += clamped;
      return clamped;
    }
    unspecifiedCount += 1;
    return Number.NaN;
  });

  if (unspecifiedCount > 0) {
    const remaining = Math.max(0, 100 - assignedTotal);
    const share = remaining / unspecifiedCount;
    for (let i = 0; i < count; i++) {
      if (Number.isNaN(sizes[i]))
        sizes[i] = clampPanelSize(share, panels[i]!);
    }
  }

  return balanceToHundred(sizes, panels);
}

function balanceToHundred(sizes: number[], panels: readonly PanelConstraints[]): number[] {
  const result = sizes.map(s => round(s, 2));
  let diff = round(100 - sum(result), 2);

  // Distribute any rounding or constraint surplus across panels with headroom.
  for (let pass = 0; pass < 3 && Math.abs(diff) >= EPSILON; pass++) {
    for (let i = result.length - 1; i >= 0 && Math.abs(diff) >= EPSILON; i--) {
      const panel = panels[i]!;
      const cur = result[i]!;
      const target = clampPanelSize(cur + diff, panel);
      const applied = round(target - cur, 2);
      if (Math.abs(applied) >= EPSILON) {
        result[i] = round(cur + applied, 2);
        diff = round(diff - applied, 2);
      }
    }
  }

  return result;
}

function isValidPanelSize(size: number, panel: PanelConstraints): boolean {
  if (size >= panel.minSize - EPSILON && size <= panel.maxSize + EPSILON)
    return true;
  if (panel.collapsible && Math.abs(size - panel.collapsedSize) <= EPSILON)
    return true;
  return false;
}

/**
 * Applies a percentage delta across the handle between `handleIndex` and
 * `handleIndex + 1`, honoring min/max bounds and collapsible snap thresholds.
 */
export function resizeAdjacentPanels(
  layout: readonly number[],
  panels: readonly PanelConstraints[],
  handleIndex: number,
  delta: number,
): number[] {
  if (handleIndex < 0 || handleIndex >= panels.length - 1 || layout.length !== panels.length)
    return [...layout];
  if (Math.abs(delta) < EPSILON)
    return [...layout];

  const leftPanel = panels[handleIndex]!;
  const rightPanel = panels[handleIndex + 1]!;
  const leftCur = layout[handleIndex]!;
  const rightCur = layout[handleIndex + 1]!;
  const pairTotal = round(leftCur + rightCur, 2);

  let nextLeft = leftCur + delta;

  // Collapsible snap hysteresis for left panel
  if (leftPanel.collapsible) {
    const threshold = leftPanel.collapsedSize + (leftPanel.minSize - leftPanel.collapsedSize) / 2;
    if (nextLeft < leftPanel.minSize) {
      nextLeft = nextLeft <= threshold ? leftPanel.collapsedSize : leftPanel.minSize;
    }
  }
  else {
    nextLeft = Math.max(leftPanel.minSize, nextLeft);
  }
  nextLeft = Math.min(leftPanel.maxSize, nextLeft);

  let nextRight = pairTotal - nextLeft;

  // Collapsible snap hysteresis for right panel
  if (rightPanel.collapsible) {
    const threshold = rightPanel.collapsedSize + (rightPanel.minSize - rightPanel.collapsedSize) / 2;
    if (nextRight < rightPanel.minSize) {
      nextRight = nextRight <= threshold ? rightPanel.collapsedSize : rightPanel.minSize;
    }
  }
  else {
    nextRight = Math.max(rightPanel.minSize, nextRight);
  }
  nextRight = Math.min(rightPanel.maxSize, nextRight);

  // Re-sync left to preserve pairTotal within bounds
  nextLeft = round(pairTotal - nextRight, 2);
  if (!isValidPanelSize(nextLeft, leftPanel) || !isValidPanelSize(nextRight, rightPanel))
    return [...layout];

  const next = [...layout];
  next[handleIndex] = round(nextLeft, 2);
  next[handleIndex + 1] = round(pairTotal - next[handleIndex]!, 2);
  return next;
}

/**
 * Collapses panel `index` to its `collapsedSize`, transferring freed space to an adjacent panel.
 */
export function collapsePanelLayout(
  layout: readonly number[],
  panels: readonly PanelConstraints[],
  index: number,
): number[] {
  const panel = panels[index];
  if (!panel || !panel.collapsible || layout.length !== panels.length)
    return [...layout];

  const cur = layout[index]!;
  if (cur <= panel.collapsedSize + EPSILON)
    return [...layout];

  const delta = round(cur - panel.collapsedSize, 2);
  const next = [...layout];
  let remaining = delta;

  // Distribute freed space starting with adjacent neighbor, spilling to other panels if capped by maxSize.
  const receivers: number[] = [];
  for (let offset = 1; offset < panels.length; offset++) {
    if (index + offset < panels.length)
      receivers.push(index + offset);
    if (index - offset >= 0)
      receivers.push(index - offset);
  }

  for (let i = 0; i < receivers.length && remaining > EPSILON; i++) {
    const j = receivers[i]!;
    const capacity = round(panels[j]!.maxSize - next[j]!, 2);
    if (capacity <= EPSILON)
      continue;
    const take = Math.min(remaining, capacity);
    next[j] = round(next[j]! + take, 2);
    remaining = round(remaining - take, 2);
  }

  // Refuse collapse if other panels cannot absorb all freed space (avoid landing in the (collapsedSize, minSize) dead zone).
  if (remaining > EPSILON)
    return [...layout];

  next[index] = panel.collapsedSize;
  return next;
}

/**
 * Expands a collapsed panel `index` to `targetSize` (defaulting to `defaultSize ?? minSize`),
 * taking space from an adjacent panel.
 */
export function expandPanelLayout(
  layout: readonly number[],
  panels: readonly PanelConstraints[],
  index: number,
  targetSize?: number,
): number[] {
  const panel = panels[index];
  if (!panel || layout.length !== panels.length)
    return [...layout];

  const desired = clamp(
    targetSize ?? panel.defaultSize ?? panel.minSize,
    panel.minSize,
    panel.maxSize,
  );
  return setPanelSizeLayout(layout, panels, index, desired);
}

/**
 * Resizes panel `index` toward `targetSize`, balancing the difference with its adjacent neighbor.
 */
export function setPanelSizeLayout(
  layout: readonly number[],
  panels: readonly PanelConstraints[],
  index: number,
  targetSize: number,
): number[] {
  const panel = panels[index];
  if (!panel || layout.length !== panels.length || panels.length < 2)
    return [...layout];

  const cur = layout[index]!;
  const clamped = clampPanelSize(targetSize, panel);
  const delta = clamped - cur;
  if (Math.abs(delta) < EPSILON)
    return [...layout];

  if (index < panels.length - 1)
    return resizeAdjacentPanels(layout, panels, index, delta);

  return resizeAdjacentPanels(layout, panels, index - 1, -delta);
}
