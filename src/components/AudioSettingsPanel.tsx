import React, { useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal, Volume1, Volume2, VolumeX, X } from 'lucide-react';
import {
  AudioSettings,
  getAudioSettings,
  playCorrectSound,
  resetAudioSettings,
  speakEnglish,
  subscribeAudioSettings,
  updateAudioSettings,
} from '../utils/audio';

const SPEED_PRESETS = [
  { label: '0.65x', value: 0.65, note: 'ゆっくり' },
  { label: '0.85x', value: 0.85, note: 'やや遅め' },
  { label: '1.0x', value: 1.0, note: '標準' },
  { label: '1.2x', value: 1.2, note: '速め' },
];

interface AudioSettingsPanelProps {
  open: boolean;
  onClose: () => void;
}

export const AudioSettingsPanel: React.FC<AudioSettingsPanelProps> = ({ open, onClose }) => {
  const [settings, setSettings] = useState<AudioSettings>(() => getAudioSettings());

  useEffect(() => {
    return subscribeAudioSettings(setSettings);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  const volPct = Math.round(settings.volume * 100);
  const VolIcon = settings.volume === 0 ? VolumeX : settings.volume < 0.5 ? Volume1 : Volume2;

  const handleTestSpeech = () => {
    speakEnglish("Hello, let's practice English together!");
  };

  const handleTestSfx = () => {
    playCorrectSound(2);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audio-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-pop-in space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-sky-600" />
            <h2 id="audio-settings-title" className="font-display text-lg font-bold text-slate-900">
              音声設定
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Volume Slider */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="audio-volume-slider" className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <VolIcon className={`h-4 w-4 ${settings.volume === 0 ? 'text-slate-400' : 'text-sky-600'}`} />
              音量
            </label>
            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {volPct}%
            </span>
          </div>
          <input
            id="audio-volume-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={volPct}
            onChange={(e) => updateAudioSettings({ volume: Number(e.target.value) / 100 })}
            className="w-full accent-sky-600 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
            <span>0%（消音）</span>
            <span>50%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Pronunciation Speed Slider */}
        <div className="space-y-3 border-t border-slate-100 pt-5">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="audio-rate-slider" className="font-medium text-slate-800">
              発音スピード
            </label>
            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {settings.rate.toFixed(2)}x
            </span>
          </div>
          <input
            id="audio-rate-slider"
            type="range"
            min={0.5}
            max={1.5}
            step={0.05}
            value={settings.rate}
            onChange={(e) => updateAudioSettings({ rate: Number(e.target.value) })}
            className="w-full accent-sky-600 cursor-pointer"
          />
          <div className="grid grid-cols-4 gap-2">
            {SPEED_PRESETS.map((p) => {
              const active = Math.abs(settings.rate - p.value) < 0.03;
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => updateAudioSettings({ rate: p.value })}
                  className={`rounded-lg border px-2 py-1.5 text-center transition-colors cursor-pointer ${
                    active
                      ? 'border-sky-500 bg-sky-50 text-sky-800 font-semibold'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-mono text-xs tabular-nums">{p.label}</div>
                  <div className="text-[10px] opacity-75">{p.note}</div>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-500">
            各問題の「ゆっくり」ボタンは設定スピードの約0.7倍で再生します。
          </p>
        </div>

        {/* SFX Toggle */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-5">
          <div>
            <div className="text-sm font-medium text-slate-800">効果音（正解・不正解など）</div>
            <div className="text-xs text-slate-500">上の音量スライダーに合わせて再生されます</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.sfxEnabled}
            onClick={() => {
              const next = !settings.sfxEnabled;
              updateAudioSettings({ sfxEnabled: next });
              if (next) handleTestSfx();
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              settings.sfxEnabled ? 'bg-sky-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.sfxEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => resetAudioSettings()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            初期値に戻す
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestSpeech}
              disabled={settings.volume === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-medium text-sky-800 hover:bg-sky-100 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="h-3.5 w-3.5" />
              テスト再生
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              完了
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
