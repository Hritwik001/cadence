import { useEffect, useState } from 'react';

export interface PerfTelemetrySnapshot {
  fps: number;
  inpMs: number | null;
  cls: number;
  lcpMs: number | null;
  mountedIssueNodes: number;
}

function countMountedIssueDomNodes(): number {
  if (typeof document === 'undefined') return 0;
  return document.querySelectorAll('[data-issue-card], [data-issue-row]').length;
}

export function usePerfTelemetry(): PerfTelemetrySnapshot {
  const [fps, setFps] = useState<number>(60);
  const [inpMs, setInpMs] = useState<number | null>(null);
  const [cls, setCls] = useState<number>(0);
  const [lcpMs, setLcpMs] = useState<number | null>(null);
  const [mountedIssueNodes, setMountedIssueNodes] = useState<number>(0);

  // 1. Lightweight rAF 500ms moving window FPS + mounted DOM node sampler
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.requestAnimationFrame !== 'function'
    ) {
      return;
    }

    let frameCount = 0;
    let windowStart = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      frameCount += 1;
      const elapsed = now - windowStart;

      if (elapsed >= 500) {
        const measuredFps = Math.min(120, Math.round((frameCount * 1000) / elapsed));
        setFps(measuredFps);
        setMountedIssueNodes(countMountedIssueDomNodes());
        frameCount = 0;
        windowStart = now;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    setMountedIssueNodes(countMountedIssueDomNodes());
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  // 2. Real Core Web Vitals (INP, CLS, LCP) via `web-vitals`
  useEffect(() => {
    let active = true;

    void import('web-vitals')
      .then(({ onINP, onCLS, onLCP }) => {
        if (!active) return;
        onINP(
          (metric) => {
            if (active) setInpMs(Math.round(metric.value));
          },
          { reportAllChanges: true },
        );
        onCLS(
          (metric) => {
            if (active) setCls(Number(metric.value.toFixed(3)));
          },
          { reportAllChanges: true },
        );
        onLCP(
          (metric) => {
            if (active) setLcpMs(Math.round(metric.value));
          },
          { reportAllChanges: true },
        );
      })
      .catch(() => {
        // Ignore in non-browser unit test environments
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    fps,
    inpMs,
    cls,
    lcpMs,
    mountedIssueNodes,
  };
}
