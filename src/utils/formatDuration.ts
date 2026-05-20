import type { Duration } from '../types/common';

/*
A timer with { seconds: 0 } will return "0ms",
which is technically correct but unusual in ROS
(it typically means "fire as fast as possible" or is a placeholder).
More critically, the factory buildTimerDeclaration uses period: { seconds: 0 },
so every test run with the default fixture will show "0ms" in the UI.
That will look like a bug during manual validation.
Maybe add a special-case display for zero.
*/

export function formatDuration(d?: Duration): string {
  if (!d) return '';
  if ('seconds' in d && typeof d.seconds === 'number') {
    const s = d.seconds;
    if (s < 1) return `${Math.round(s * 1000)}ms`;
    return `${s}s`;
  }
  if ('nanoseconds' in d && typeof d.nanoseconds === 'number') {
    const ms = Math.round(d.nanoseconds / 1_000_000);
    return `${ms}ms`;
  }
  return '';
}
