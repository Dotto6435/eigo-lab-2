import React, { useState } from 'react';
import { Volume2, Turtle } from 'lucide-react';
import { speakEnglish } from '../utils/audio';

interface AudioButtonProps {
  text: string;
  label?: string;
  showSlow?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'surface';
}

export const AudioButton: React.FC<AudioButtonProps> = ({
  text,
  label = '発音をきく',
  showSlow = false,
  size = 'md',
  variant = 'surface',
}) => {
  const [speakingMode, setSpeakingMode] = useState<'none' | 'normal' | 'slow'>('none');

  const trigger = (mode: 'normal' | 'slow') => {
    setSpeakingMode(mode);
    speakEnglish(text, {
      slow: mode === 'slow',
      onStart: () => setSpeakingMode(mode),
      onEnd: () => setSpeakingMode('none'),
    });
  };

  const mainClass =
    size === 'lg'
      ? 'px-6 py-3.5 text-base rounded-xl gap-2.5 min-h-[48px]'
      : size === 'sm'
        ? 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5 min-h-[34px]'
        : 'px-4 py-2.5 text-sm rounded-lg gap-2 min-h-[42px]';

  const variantClass =
    variant === 'primary'
      ? 'bg-sky-600 text-white hover:bg-sky-700 shadow-sm'
      : 'bg-white text-slate-800 border border-slate-200 hover:border-sky-300 hover:text-sky-700';

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => trigger('normal')}
        aria-label={label}
        className={`inline-flex items-center justify-center font-medium transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${mainClass} ${variantClass}`}
      >
        {speakingMode === 'normal' ? (
          <span className="inline-flex items-end gap-[2px] h-4 w-4 justify-center" aria-hidden="true">
            <span className="w-[3px] h-full rounded-full bg-current sound-wave-bar" style={{ animationDelay: '0ms' }} />
            <span className="w-[3px] h-full rounded-full bg-current sound-wave-bar" style={{ animationDelay: '150ms' }} />
            <span className="w-[3px] h-full rounded-full bg-current sound-wave-bar" style={{ animationDelay: '300ms' }} />
          </span>
        ) : (
          <Volume2 className={size === 'lg' ? 'h-5 w-5' : size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        )}
        <span>{speakingMode === 'normal' ? '再生中...' : label}</span>
      </button>

      {showSlow && (
        <button
          type="button"
          onClick={() => trigger('slow')}
          aria-label="ゆっくり再生"
          className={`inline-flex items-center justify-center gap-1.5 font-medium border border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:text-amber-700 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
            size === 'lg'
              ? 'px-4 py-3.5 text-sm rounded-xl min-h-[48px]'
              : 'px-3 py-2.5 text-xs rounded-lg min-h-[42px]'
          }`}
        >
          <Turtle className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
          <span>{speakingMode === 'slow' ? '再生中' : 'ゆっくり'}</span>
        </button>
      )}
    </div>
  );
};
