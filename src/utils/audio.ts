// Web Speech API TTS + Web Audio API feedback chimes with persisted audio settings

export interface AudioSettings {
  volume: number; // 0.0 - 1.0
  rate: number; // 0.5 - 1.5
  sfxEnabled: boolean;
}

const AUDIO_SETTINGS_KEY = 'eigo_lab_audio_settings_v1';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  volume: 0.9,
  rate: 0.95,
  sfxEnabled: true,
};

let audioCtx: AudioContext | null = null;
let currentSettings: AudioSettings = loadAudioSettingsInternal();
const listeners = new Set<(settings: AudioSettings) => void>();

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function loadAudioSettingsInternal(): AudioSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      volume:
        typeof parsed.volume === 'number' && !Number.isNaN(parsed.volume)
          ? clamp(parsed.volume, 0, 1)
          : DEFAULT_AUDIO_SETTINGS.volume,
      rate:
        typeof parsed.rate === 'number' && !Number.isNaN(parsed.rate)
          ? clamp(parsed.rate, 0.5, 1.5)
          : DEFAULT_AUDIO_SETTINGS.rate,
      sfxEnabled:
        typeof parsed.sfxEnabled === 'boolean'
          ? parsed.sfxEnabled
          : DEFAULT_AUDIO_SETTINGS.sfxEnabled,
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

function persistSettings(next: AudioSettings) {
  currentSettings = next;
  try {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  listeners.forEach((fn) => fn(next));
}

export function getAudioSettings(): AudioSettings {
  return { ...currentSettings };
}

export function updateAudioSettings(patch: Partial<AudioSettings>): AudioSettings {
  const next: AudioSettings = {
    volume:
      patch.volume !== undefined ? clamp(Number(patch.volume), 0, 1) : currentSettings.volume,
    rate: patch.rate !== undefined ? clamp(Number(patch.rate), 0.5, 1.5) : currentSettings.rate,
    sfxEnabled: patch.sfxEnabled !== undefined ? patch.sfxEnabled : currentSettings.sfxEnabled,
  };
  persistSettings(next);
  return next;
}

export function resetAudioSettings(): AudioSettings {
  persistSettings({ ...DEFAULT_AUDIO_SETTINGS });
  return { ...DEFAULT_AUDIO_SETTINGS };
}

export function subscribeAudioSettings(listener: (settings: AudioSettings) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setSfxEnabled(enabled: boolean) {
  updateAudioSettings({ sfxEnabled: enabled });
}

export function getSfxEnabled() {
  return currentSettings.sfxEnabled;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0
) {
  if (!currentSettings.sfxEnabled || currentSettings.volume <= 0) return;
  const ctx = getCtx();
  if (!ctx) return;

  const scaledPeak = Math.max(0.0002, gainPeak * currentSettings.volume);
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(scaledPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCorrectSound(combo = 1) {
  const boost = Math.min(combo - 1, 6) * 28;
  playTone(523.25 + boost, 0.14, 'triangle', 0.09, 0);
  playTone(659.25 + boost, 0.22, 'triangle', 0.09, 0.07);
}

export function playWrongSound() {
  playTone(230, 0.14, 'sawtooth', 0.04, 0);
  playTone(190, 0.22, 'triangle', 0.06, 0.09);
}

export function playTapSound() {
  playTone(640, 0.055, 'sine', 0.04, 0);
}

export function playFlipSound() {
  playTone(420, 0.05, 'triangle', 0.035, 0);
  playTone(540, 0.05, 'triangle', 0.03, 0.025);
}

export function playFinishSound() {
  playTone(523.25, 0.16, 'triangle', 0.08, 0);
  playTone(659.25, 0.16, 'triangle', 0.08, 0.1);
  playTone(783.99, 0.18, 'triangle', 0.08, 0.2);
  playTone(1046.5, 0.34, 'triangle', 0.09, 0.32);
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking() {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakEnglish(
  text: string,
  options?: {
    rate?: number;
    slow?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
  }
) {
  if (!isSpeechSupported() || currentSettings.volume <= 0) {
    options?.onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    const baseRate = options?.rate ?? currentSettings.rate;
    utterance.rate = options?.slow ? clamp(Number((baseRate * 0.72).toFixed(2)), 0.45, 1.1) : baseRate;
    utterance.volume = clamp(currentSettings.volume, 0, 1);
    utterance.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang === 'en-US' && /natural|google|samantha|ava|allison|zira/i.test(v.name)) ||
      voices.find((v) => v.lang === 'en-US') ||
      voices.find((v) => v.lang.startsWith('en-'));
    if (preferred) {
      utterance.voice = preferred;
    }

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => options?.onEnd?.();
    utterance.onerror = () => options?.onEnd?.();

    window.speechSynthesis.speak(utterance);
  } catch {
    options?.onEnd?.();
  }
}
