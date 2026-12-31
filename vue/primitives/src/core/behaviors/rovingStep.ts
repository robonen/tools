export type RovingOrientation = 'horizontal' | 'vertical' | 'both';
export type RovingAction = 'left' | 'right' | 'up' | 'down' | 'first' | 'last';

// Turns a physical roving action into a logical step (-1, +1, 'first', 'last').
export function resolveRovingStep(
  action: RovingAction,
  orientation: RovingOrientation = 'both',
  dir: 'ltr' | 'rtl' = 'ltr',
): -1 | 1 | 'first' | 'last' | undefined {
  if (action === 'first' || action === 'last')
    return action;

  if (action === 'left' || action === 'right') {
    if (orientation === 'vertical')
      return undefined;

    const forward = action === 'right';
    return (dir === 'rtl' ? !forward : forward) ? 1 : -1;
  }

  if (orientation === 'horizontal')
    return undefined;

  return action === 'down' ? 1 : -1;
}
