export function usePlayMode() {
  const compact = ref(false);
  const manual = ref(false);
  let lock: WakeLockSentinel | undefined;
  let acquiring = false;
  async function syncWake() {
    if (!compact.value || document.hidden) {
      const old = lock;
      lock = undefined;
      await old?.release().catch(() => {});
      return;
    }
    if (!navigator.wakeLock || acquiring || (lock && !lock.released)) return;
    acquiring = true;
    try {
      const current = await navigator.wakeLock.request("screen");
      if (compact.value && !document.hidden) lock = current;
      else await current.release();
    } catch {
      /* Power saving or browser policy can deny the lock. */
    } finally {
      acquiring = false;
    }
  }
  function leave() {
    compact.value = false;
    manual.value = false;
    void syncWake();
  }
  function fullscreenChanged() {
    if (!document.fullscreenElement) leave();
  }
  function switchMode() {
    if (compact.value) {
      leave();
      if (document.fullscreenElement)
        void document.exitFullscreen().catch(() => {});
    } else {
      compact.value = true;
      manual.value = false;
      // The compact layout works even when the browser keeps its own controls.
      if (document.fullscreenEnabled)
        void document.documentElement.requestFullscreen().catch(() => {});
      void syncWake();
    }
    nextTick(() => window.scrollTo(0, 0));
  }
  onMounted(() => {
    document.addEventListener("fullscreenchange", fullscreenChanged);
    document.addEventListener("visibilitychange", syncWake);
  });
  onUnmounted(() => {
    document.removeEventListener("fullscreenchange", fullscreenChanged);
    document.removeEventListener("visibilitychange", syncWake);
    leave();
  });
  return { compact, manual, switchMode };
}
