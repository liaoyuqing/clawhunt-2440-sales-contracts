import { useEffect, useState } from 'react';

/** 传入 fixedNow 时用于测试/截图固定时钟；否则每秒刷新，驱动倒计时。 */
export function useNow(fixedNow?: Date): Date {
  const [now, setNow] = useState<Date>(() => fixedNow ?? new Date());

  useEffect(() => {
    if (fixedNow) {
      return undefined;
    }
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [fixedNow]);

  return fixedNow ?? now;
}
