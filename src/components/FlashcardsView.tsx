import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Search,
  Star,
  CheckCircle2,
  Clock,
  AlertCircle,
  BookOpen,
  Layers,
} from 'lucide-react';
import { VocabItem } from '../data/vocabData';
import { QuizDirection, ScopeFilter, UserStats, WordStatus } from '../types';
import { formatProgramLabel } from '../utils/quizHelper';
import { ScopeSelector } from './ScopeSelector';
import { AudioButton } from './AudioButton';
import { playFlipSound, playTapSound, speakEnglish } from '../utils/audio';

interface FlashcardsViewProps {
  items: VocabItem[];
  scope: ScopeFilter;
  onScopeChange: (next: ScopeFilter) => void;
  stats: UserStats;
  direction: QuizDirection;
  onDirectionChange: (dir: QuizDirection) => void;
  onRate: (wordId: string, rating: 'mastered' | 'learning' | 'review') => void;
}

const STATUS_META: Record<WordStatus, { label: string; cls: string }> = {
  unseen: { label: '未学習', cls: 'text-slate-500' },
  learning: { label: '学習中', cls: 'text-amber-700' },
  review: { label: '要復習', cls: 'text-rose-700' },
  mastered: { label: '習得済', cls: 'text-emerald-700' },
};

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  items,
  scope,
  onScopeChange,
  stats,
  direction,
  onDirectionChange,
  onRate,
}) => {
  const [subView, setSubView] = useState<'deck' | 'list'>('deck');
  const [query, setQuery] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.term.toLowerCase().includes(q) ||
        i.fullMeaning.toLowerCase().includes(q) ||
        i.unit.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setCardIndex(0);
    setFlipped(false);
  }, [items.length, scope.grade, scope.program, scope.unit, scope.importantOnly, scope.focusStatus, query]);

  const current = filteredList[cardIndex];
  const currentStatus: WordStatus = current ? stats.words[current.id]?.status ?? 'unseen' : 'unseen';

  const go = (delta: number) => {
    if (filteredList.length === 0) return;
    playTapSound();
    setFlipped(false);
    setCardIndex((prev) => (prev + delta + filteredList.length) % filteredList.length);
  };

  const toggleFlip = () => {
    playFlipSound();
    setFlipped((f) => !f);
  };

  const handleRate = (rating: 'mastered' | 'learning' | 'review') => {
    if (!current) return;
    onRate(current.id, rating);
    if (cardIndex + 1 < filteredList.length) {
      setFlipped(false);
      setCardIndex((i) => i + 1);
    }
  };

  useEffect(() => {
    if (subView !== 'deck') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === ' ') {
        e.preventDefault();
        toggleFlip();
      } else if (e.key === 'ArrowRight') {
        go(1);
      } else if (e.key === 'ArrowLeft') {
        go(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="space-y-5 animate-pop-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            スマート単語帳
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-600">
            単元ごとにカードをめくったり、検索して意味と発音を確認できます。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white border-2 border-slate-200 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => onDirectionChange('en-to-ja')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                direction === 'en-to-ja' ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              英語２（表: 英）
            </button>
            <button
              type="button"
              onClick={() => onDirectionChange('ja-to-en')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                direction === 'ja-to-en' ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              日本語２（表: 日）
            </button>
          </div>

          <div className="inline-flex rounded-xl bg-white border-2 border-slate-200 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setSubView('deck')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                subView === 'deck' ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              カード
            </button>
            <button
              type="button"
              onClick={() => setSubView('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                subView === 'list' ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              一覧表
            </button>
          </div>
        </div>
      </div>

      <ScopeSelector scope={scope} onChange={onScopeChange} matchCount={filteredList.length} compact />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="英単語・意味・単元で検索..."
          className="h-11 w-full rounded-xl border-2 border-slate-200 bg-white pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
        />
      </div>

      {filteredList.length === 0 ? (
        <div className="game-card rounded-3xl border-slate-200 bg-white p-10 text-center font-medium text-slate-500">
          条件に合う単語が見つかりませんでした。フィルタをゆるめてみてください。
        </div>
      ) : subView === 'deck' && current ? (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 tabular-nums">
            <span>
              {current.grade}年 · {formatProgramLabel(current.program)} · {current.unit}
              {current.important ? ' · 重要 *' : ''}
            </span>
            <span className={STATUS_META[currentStatus].cls}>
              {STATUS_META[currentStatus].label}
              <span className="mx-1.5 text-slate-300" aria-hidden="true">|</span>
              <span className="font-mono text-slate-700">
                {cardIndex + 1} / {filteredList.length}
              </span>
            </span>
          </div>

          {/* 3D Flip Card — Text & Audio only, zero images */}
          <div
            className="flip-stage cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="カードをめくる"
            onClick={toggleFlip}
            onKeyDown={(e) => {
              if (e.key === 'Enter') toggleFlip();
            }}
          >
            <div className={`flip-card-inner relative h-[300px] sm:h-[320px] w-full ${flipped ? 'is-flipped' : ''}`}>
              {/* Front Face */}
              <div className="flip-face game-card absolute inset-0 rounded-3xl border-slate-200 bg-white p-6 sm:p-8 flex flex-col items-center justify-between text-center">
                <div className="text-xs font-bold text-slate-400">
                  {direction === 'en-to-ja' ? 'English（タップ または Space で裏返す）' : 'Japanese（タップ または Space で裏返す）'}
                </div>

                <div className="space-y-4 w-full">
                  {direction === 'en-to-ja' ? (
                    <div className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                      {current.term}
                    </div>
                  ) : (
                    <>
                      <div className="text-xs font-bold text-slate-500">品詞: {current.pos}</div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                        {current.meaning}
                      </div>
                    </>
                  )}

                  {direction === 'en-to-ja' && (
                    <div onClick={(e) => e.stopPropagation()} className="flex justify-center pt-1">
                      <AudioButton text={current.spoken} label="発音をきく" showSlow />
                    </div>
                  )}
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-600">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>答えを見る</span>
                </div>
              </div>

              {/* Back Face — Clean, spacious text & audio layout (no image) */}
              <div className="flip-face flip-face-back game-card absolute inset-0 rounded-3xl border-sky-300 bg-sky-50/40 p-6 sm:p-8 flex flex-col items-center justify-between text-center">
                <div className="w-full flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>{formatProgramLabel(current.program)} · {current.unit}</span>
                  <span>品詞: {current.pos}</span>
                </div>

                <div className="space-y-3 max-w-lg">
                  <div className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
                    {current.term}
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-sky-900 leading-relaxed">
                    {current.fullMeaning}
                  </div>
                  <div onClick={(e) => e.stopPropagation()} className="flex justify-center pt-2">
                    <AudioButton text={current.spoken} label="発音再生" showSlow size="sm" />
                  </div>
                </div>

                <div className="text-center text-xs font-bold text-slate-400">
                  下のボタンで習熟度を記録できます
                </div>
              </div>
            </div>
          </div>

          {/* Tactile Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => go(-1)}
              className="game-btn-press inline-flex items-center gap-1 rounded-xl border-2 border-slate-200 border-b-4 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 active:border-b-2 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              前へ
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleRate('review')}
                className="game-btn-press inline-flex items-center gap-1.5 rounded-xl border-b-4 border-rose-700 bg-rose-500 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-rose-400 active:border-b-2 cursor-pointer whitespace-nowrap"
              >
                <AlertCircle className="h-4 w-4" />
                まだ難しい
              </button>
              <button
                type="button"
                onClick={() => handleRate('learning')}
                className="game-btn-press inline-flex items-center gap-1.5 rounded-xl border-b-4 border-amber-600 bg-amber-400 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-amber-950 hover:bg-amber-300 active:border-b-2 cursor-pointer whitespace-nowrap"
              >
                <Clock className="h-4 w-4" />
                あやふや
              </button>
              <button
                type="button"
                onClick={() => handleRate('mastered')}
                className="game-btn-press inline-flex items-center gap-1.5 rounded-xl border-b-4 border-emerald-700 bg-emerald-500 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-400 active:border-b-2 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" />
                わかった！
              </button>
            </div>

            <button
              type="button"
              onClick={() => go(1)}
              className="game-btn-press inline-flex items-center gap-1 rounded-xl border-2 border-slate-200 border-b-4 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 active:border-b-2 cursor-pointer"
            >
              次へ
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="game-card overflow-hidden rounded-3xl border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b-2 border-slate-100 bg-slate-50 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">単語・表現</th>
                  <th className="px-4 py-3.5">意味</th>
                  <th className="px-4 py-3.5 hidden md:table-cell">単元</th>
                  <th className="px-4 py-3.5">習熟度</th>
                  <th className="px-4 py-3.5 text-right">音声</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredList.map((item) => {
                  const st = stats.words[item.id]?.status ?? 'unseen';
                  return (
                    <tr key={item.id} className="hover:bg-sky-50/40 transition-colors">
                      <td className="px-4 py-3 font-display font-bold text-slate-900 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {item.term}
                          {item.important && (
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-label="重要" />
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">{item.fullMeaning}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap hidden md:table-cell">
                        {item.grade}年 · {formatProgramLabel(item.program)} · {item.unit}
                      </td>
                      <td className={`px-4 py-3 text-xs font-bold whitespace-nowrap ${STATUS_META[st].cls}`}>
                        {STATUS_META[st].label}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => speakEnglish(item.spoken)}
                          className="game-btn-press rounded-lg border-2 border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-sky-400 hover:text-sky-700 cursor-pointer whitespace-nowrap"
                        >
                          再生
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
