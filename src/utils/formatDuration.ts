import type { Duration } from '../types/common';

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
