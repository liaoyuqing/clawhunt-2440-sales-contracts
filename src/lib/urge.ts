export const URGE_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface UrgeState {
  canUrge: boolean;
  nextUrgeAt: Date | null;
  remainingMs: number;
}

/** 24 小时窗口内已催签则不可再次催签（含恰好 24 小时边界，按已催签处理）。 */
export function getUrgeState(lastUrgedAt: string | null, now: Date): UrgeState {
  if (!lastUrgedAt) {
    return { canUrge: true, nextUrgeAt: null, remainingMs: 0 };
  }
  const last = new Date(lastUrgedAt).getTime();
  const next = last + URGE_WINDOW_MS;
  const remainingMs = next - now.getTime();
  if (remainingMs < 0) {
    return { canUrge: true, nextUrgeAt: null, remainingMs: 0 };
  }
  return { canUrge: false, nextUrgeAt: new Date(next), remainingMs };
}
