import type { TickKind } from '../../../internal/scale';
import { formatClock, formatFrames, formatTimecode, secondsToFrames } from '../../../internal/scale';

/** How tick labels are rendered. */
export type TimeRulerMode = 'seconds' | 'timecode' | 'frames';

/** Writing direction. */
export type TimeRulerDirection = 'ltr' | 'rtl';

export function modeToTickKind(mode: TimeRulerMode): TickKind {
  switch (mode) {
    case 'timecode':
    case 'frames':
      return 'timecode';
    case 'seconds':
    default:
      return 'time';
  }
}

export function tickFormatFor(
  mode: TimeRulerMode,
  fps: number,
): ((seconds: number) => string) | undefined {
  if (mode !== 'frames')
    return undefined;
  return (seconds: number) => formatFrames(secondsToFrames(seconds, fps));
}

export function formatTimeForMode(
  seconds: number,
  mode: TimeRulerMode,
  fps: number,
  dropFrame = false,
): string {
  switch (mode) {
    case 'timecode':
      return formatTimecode(seconds, fps, dropFrame);
    case 'frames':
      return formatFrames(secondsToFrames(seconds, fps));
    case 'seconds':
    default:
      return formatClock(seconds);
  }
}
