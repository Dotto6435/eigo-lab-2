import React from 'react';
import { AppView } from '../types';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onQuickStart: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'home', label: 'ホーム' },
  { id: 'practice', label: '学習モード' },
  { id: 'flashcards', label: '単語帳' },
  { id: 'progress', label: '進捗グラフ' },
];

export const TopNav: React.FC<TopNavProps> = ({ activeView, onNavigate, onQuickStart }) => {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-sky-100 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 h-16">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-xl font-extrabold tracking-tight text-sky-600 hover:text-sky-700 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
        >
          Eigo Lab 2
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="メインナビゲーション" className="hidden md:flex items-center gap-7 text-sm font-bold">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded ${
                  isActive ? 'text-sky-600' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-1 rounded-t-full bg-sky-500" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary tactile game CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onQuickStart}
            className="game-btn-press rounded-xl border-b-4 border-sky-700 bg-sky-500 px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-sky-400 active:border-b-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
          >
            すぐ挑戦
          </button>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="モバイルナビゲーション"
        className="flex md:hidden items-center justify-around border-t border-sky-100 bg-white px-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`py-2.5 px-3 text-xs font-bold whitespace-nowrap shrink-0 border-b-[3px] transition-colors ${
                isActive ? 'border-sky-500 text-sky-600' : 'border-transparent text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
