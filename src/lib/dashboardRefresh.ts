// Serialize refreshes and keep one pending refresh when events arrive in a burst.
export function createDashboardRefresh(refresh: () => Promise<unknown>, delay = 150) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let pending = false;
  let disposed = false;
  async function run() {
    timer = undefined;
    if (disposed) return;
    running = true;
    pending = false;
    try { await refresh(); } catch { /* The query exposes the error to the UI. */ }
    finally {
      running = false;
      if (pending && !disposed) timer = setTimeout(run, delay);
    }
  }
  return {
    request() {
      if (disposed) return;
      pending = true;
      if (!running && timer === undefined) timer = setTimeout(run, delay);
    },
    dispose() {
      disposed = true;
      if (timer !== undefined) clearTimeout(timer);
    },
  };
}
