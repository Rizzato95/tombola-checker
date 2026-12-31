type Cue = "mark" | "undo" | "near" | "win" | "full";
const vibration: Record<Cue, number | number[]> = {
  mark: 15,
  undo: [10, 45, 10],
  near: [18, 50, 24],
  win: [35, 50, 65],
  full: [65, 60, 65, 60, 130],
};
// Short synthesized UI effects. Each pair is the start/end frequency of a sweep.
const effects: Record<Cue, [number, number, number]> = {
  mark: [780, 1050, 0.075],
  undo: [540, 270, 0.1],
  near: [720, 1350, 0.17],
  win: [550, 1550, 0.32],
  full: [420, 1850, 0.55],
};
export function useFeedback() {
  const sound = ref(true),
    haptics = ref(true),
    smart = ref(true);
  const canVibrate = typeof navigator.vibrate === "function";
  const canSound = typeof AudioContext !== "undefined";
  let audio: AudioContext | undefined;
  const key = "tombola.preferences.v1";
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
    sound.value = saved.sound !== false;
    haptics.value = saved.haptics !== false;
    smart.value = saved.smart !== false;
  } catch {
    /* Optional settings */
  }
  if (!canSound) sound.value = false;
  if (!canVibrate) haptics.value = false;
  watch([sound, haptics, smart], ([sound, haptics, smart]) => {
    try {
      localStorage.setItem(key, JSON.stringify({ sound, haptics, smart }));
    } catch {
      /* Ephemeral settings */
    }
  });
  function play(cue: Cue) {
    if (haptics.value && canVibrate) {
      try {
        navigator.vibrate(vibration[cue]);
      } catch {
        /* Unsupported by device */
      }
    }
    if (!sound.value || !canSound) return;
    try {
      audio ??= new AudioContext();
      if (audio.state !== "running") void audio.resume().catch(() => {});
      const [from, to, duration] = effects[cue];
      const start = audio.currentTime;
      const tone = audio.createOscillator(),
        gain = audio.createGain();
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(to, start + duration * 0.55);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.085, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + duration);
    } catch {
      /* Keep the game usable when audio is unavailable. */
    }
  }
  onUnmounted(() => {
    void audio?.close().catch(() => {});
  });
  return { sound, haptics, smart, canVibrate, canSound, play };
}
