import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { playClick, playKey, setSoundEnabled, unlockAudio } from '../utils/sfx';

type Effects = {
  pulses: boolean;
  setPulses: (v: boolean) => void;
  sound: boolean;
  setSound: (v: boolean) => void;
};

const EffectsContext = createContext<Effects>({ pulses: true, setPulses: () => {}, sound: true, setSound: () => {} });
export const useEffects = () => useContext(EffectsContext);

// Every visit starts with effects and sound ON; what the visitor switches is kept only for that visit
// (sessionStorage: survives reloads in the same tab, resets in a new tab / new visit).
const read = (key: string, fallback: boolean) => {
  try {
    const v = sessionStorage.getItem(key);
    return v === null ? fallback : v === '1';
  } catch {
    return fallback;
  }
};
const write = (key: string, v: boolean) => {
  try { sessionStorage.setItem(key, v ? '1' : '0'); } catch { /* storage unavailable: keep in memory only */ }
};

/** Background pulses + UI sounds, both switchable and remembered per visitor. */
export const EffectsProvider = ({ children }: { children: ReactNode }) => {
  const [pulses, setPulsesState] = useState(() => read('fx-pulses', true));
  const [sound, setSoundState] = useState(() => read('fx-sound', true));

  const setPulses = (v: boolean) => { setPulsesState(v); write('fx-pulses', v); };
  const setSound = (v: boolean) => {
    setSoundState(v);
    write('fx-sound', v);
    setSoundEnabled(v);
    if (v) playClick(); // confirmation only when turning sound ON
  };

  useEffect(() => { setSoundEnabled(sound); }, [sound]);

  // Global sound hooks: a blip on clicks of interactive elements, a soft tick while typing in fields
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest('[data-no-sfx]')) return; // the sound switch handles its own feedback
      if (el?.closest('button, a, [role="button"], input[type="submit"], [data-sfx]')) playClick();
    };
    // 'input' fires for every typed character on any keyboard. Phone keyboards don't report the key in
    // keydown (Android sends "Unidentified"), so listening to keydown alone left mobile typing silent.
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && t.matches('input, textarea');
    const onInput = (e: Event) => { if (isField(e.target)) playKey(); };
    // Enter that sends the chat doesn't change the text (no 'input' event): tick it here
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && isField(e.target)) playKey(); };
    // iOS only lets audio start inside a touch/click: unlock it on the first one
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('input', onInput, true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchend', unlock, { passive: true });
    window.addEventListener('click', unlock);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('input', onInput, true);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchend', unlock);
      window.removeEventListener('click', unlock);
    };
  }, []);

  return <EffectsContext.Provider value={{ pulses, setPulses, sound, setSound }}>{children}</EffectsContext.Provider>;
};
