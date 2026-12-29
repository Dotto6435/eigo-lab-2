import React from 'react';
import { RotateCcw, ArrowRight, CheckCircle2, AlertCircle, Trophy, Star } from 'lucide-react';
import { SessionResult } from '../types';
import { VOCAB_ITEMS } from '../data/vocabData';
import { AudioButton } from './AudioButton';

interface SessionSummaryProps {
  result: SessionResult;
  onRetryAll: () => void;
  onRetryMissed: (missedIds: string[]) => void;
  onBackToModes: () => void;
  onViewProgress: () => void;
}

export const SessionSummary: React.FC<SessionSummaryProps> = ({
  result,
  onRetryAll,
  onRetryMissed,
  onBackToModes,
  onViewProgress,
}) => {
  const accuracy = result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0;
  const missedWords = VOCAB_ITEMS.filter((v) => result.missedIds.includes(v.id));

  const gradeInfo =
    accuracy === 100
      ? { rank: 'S', stars: 3, bg: 'bg-amber-400 border-amber-600 text-amber-950', headline: 'パーフェクト！すごい集中力です' }
      : accuracy >= 80
        ? { rank: 'A', stars: 3, bg: 'bg-emerald-500 border-emerald-700 text-white', headline: 'ステージクリア！この調子です' }
        : accuracy >= 50
          ? { rank: 'B', stars: 2, bg: 'bg-sky-500 border-sky-700 text-white', headline: 'ナイスチャレンジ！復習で伸ばそう' }
          : { rank: 'C', stars: 1, bg: 'bg-slate-600 border-slate-800 text-white', headline: 'もう一回チャレンジしてみよう！' };

  return (
    <div className="animate-pop-in mx-auto max-w-3xl game-card rounded-3xl border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 pb-6 border-b-2 border-slate-100">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-b-4 font-display text-4xl font-extrabold shadow-sm animate-combo-pop ${gradeInfo.bg}`}
          >
            {gradeInfo.rank}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>リザルト</span>
              <span className="mx-1 text-slate-300" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5">
                {[0, 1, 2].map((i) => (
                  <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${
                      i < gradeInfo.stars ? 'fill-amber-400 text-amber-500' : 'text-slate-200'
                    }`}
                  />
                ))}
              </span>
            </div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900">{gradeInfo.headline}</h2>
          </div>
        </div>

        <div className="sm:text-right">
          <div className="font-mono text-4xl font-extrabold text-sky-600 tabular-nums">{accuracy}%</div>
          <div className="text-xs font-bold text-slate-500">正答率</div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-6 border-b-2 border-slate-100">
        <div className="rounded-2xl bg-sky-50 border-2 border-sky-100 p-3.5 text-center">
          <div className="text-xs font-bold text-sky-700">正解数</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-sky-900 tabular-nums">
            {result.correct}
            <span className="text-sm font-bold text-sky-500"> / {result.total}</span>
          </div>
        </div>
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-100 p-3.5 text-center">
          <div className="text-xs font-bold text-amber-700">最大コンボ</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-amber-600 tabular-nums">
            {result.bestCombo}
            <span className="text-xs font-bold ml-1">連続</span>
          </div>
        </div>
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-100 p-3.5 text-center">
          <div className="text-xs font-bold text-emerald-700">獲得XP</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
            +{result.xpEarned}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-50 border-2 border-slate-200 p-3.5 text-center">
          <div className="text-xs font-bold text-slate-500">
            {result.elapsedSec !== undefined ? 'クリアタイム' : '復習対象'}
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-slate-800 tabular-nums">
            {result.elapsedSec !== undefined ? `${result.elapsedSec}秒` : `${missedWords.length}語`}
          </div>
        </div>
      </div>

      {missedWords.length > 0 ? (
        <div className="py-6 border-b-2 border-slate-100">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-3">
            <AlertCircle className="h-4 w-4 text-rose-500" />
            <span>もう一度確認したい単語（{missedWords.length}語）</span>
          </div>
          <div className="divide-y divide-slate-100 rounded-2xl border-2 border-slate-200 bg-slate-50/60">
            {missedWords.map((w) => (
              <div key={w.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-display font-bold text-slate-900">{w.term}</span>
                    <span className="text-xs text-slate-500">
                      {w.program} · {w.unit}
                    </span>
                  </div>
                  <div className="text-sm text-slate-600 truncate">{w.fullMeaning}</div>
                </div>
                <AudioButton text={w.spoken} label="聞く" size="sm" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="py-6 border-b-2 border-slate-100 flex items-center gap-2.5 text-emerald-700 font-bold">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span className="text-sm">まちがえた単語はありません。全問クリア！</span>
        </div>
      )}

      <div className="pt-6 flex flex-wrap items-center gap-3">
        {missedWords.length > 0 && (
          <button
            type="button"
            onClick={() => onRetryMissed(result.missedIds)}
            className="game-btn-press inline-flex items-center gap-2 rounded-xl border-b-4 border-rose-700 bg-rose-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-400 active:border-b-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            まちがえた語だけ再挑戦
          </button>
        )}
        <button
          type="button"
          onClick={onRetryAll}
          className="game-btn-press inline-flex items-center gap-2 rounded-xl border-b-4 border-sky-700 bg-sky-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-400 active:border-b-2 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4" />
          もう一度プレイ
        </button>
        <button
          type="button"
          onClick={onViewProgress}
          className="game-btn-press inline-flex items-center gap-2 rounded-xl border-2 border-slate-200 border-b-4 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 active:border-b-2 cursor-pointer whitespace-nowrap"
        >
          進捗グラフを見る
          <ArrowRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onBackToModes}
          className="ml-auto text-sm font-bold text-slate-500 hover:text-slate-800 px-2 py-1 cursor-pointer whitespace-nowrap"
        >
          モード一覧へ戻る
        </button>
      </div>
    </div>
  );
};
