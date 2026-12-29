import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, ArrowRight, Flame } from 'lucide-react';
import { VocabItem } from '../../data/vocabData';
import { QuizDirection, SessionResult } from '../../types';
import { formatProgramLabel, pickDistractors, shuffle } from '../../utils/quizHelper';
import { AudioButton } from '../AudioButton';
import { playCorrectSound, playWrongSound, speakEnglish } from '../../utils/audio';

interface ChoiceQuizProps {
  questions: VocabItem[];
  pool: VocabItem[];
  direction: QuizDirection;
  onAnswer: (wordId: string, isCorrect: boolean, combo: number) => void;
  onFinish: (result: SessionResult) => void;
  onExit: () => void;
}

export const ChoiceQuiz: React.FC<ChoiceQuizProps> = ({
  questions,
  pool,
  direction,
  onAnswer,
  onFinish,
  onExit,
}) => {
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [lastXpGain, setLastXpGain] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);

  const current = questions[index];

  // Freeze distractors & order per question (so clicking never moves choices),
  // while guaranteeing fresh random distractors & positions on every question/replay!
  const options = useMemo(() => {
    if (!current) return [];
    const distractors = pickDistractors(current, pool, 3);
    return shuffle([current, ...distractors]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, current?.id]);

  useEffect(() => {
    if (current && direction === 'en-to-ja') {
      speakEnglish(current.spoken);
    }
  }, [current, direction]);

  const handleSelect = useCallback(
    (choice: VocabItem) => {
      if (!current || selectedId !== null) return;
      setSelectedId(choice.id);
      const isCorrect = choice.id === current.id;

      if (isCorrect) {
        const nextCombo = combo + 1;
        const gained = 10 + Math.min(nextCombo - 1, 5) * 3;
        setCombo(nextCombo);
        setBestCombo((b) => Math.max(b, nextCombo));
        setCorrectCount((c) => c + 1);
        setXpEarned((x) => x + gained);
        setLastXpGain(gained);
        playCorrectSound(nextCombo);
        onAnswer(current.id, true, nextCombo);
      } else {
        setCombo(0);
        setXpEarned((x) => x + 2);
        setLastXpGain(2);
        setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
        playWrongSound();
        onAnswer(current.id, false, 0);
      }

      if (direction === 'ja-to-en') {
        speakEnglish(current.spoken);
      }
    },
    [combo, current, direction, onAnswer, selectedId]
  );

  const handleNext = useCallback(() => {
    if (index + 1 >= questions.length) {
      onFinish({
        mode: 'choice',
        total: questions.length,
        correct: correctCount,
        bestCombo,
        xpEarned: xpEarned + 25,
        missedIds,
      });
      return;
    }
    setIndex((i) => i + 1);
    setSelectedId(null);
  }, [bestCombo, correctCount, index, missedIds, onFinish, questions.length, xpEarned]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedId === null) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const opt = options[Number(e.key) - 1];
          if (opt) handleSelect(opt);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handleSelect, options, selectedId]);

  if (!current) return null;

  const progressPct = Math.round(((index + (selectedId ? 1 : 0)) / questions.length) * 100);
  const isAnswered = selectedId !== null;
  const isCurrentCorrect = selectedId === current.id;

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-pop-in">
      {/* Game HUD progress row */}
      <div className="flex items-center justify-between gap-4 text-sm">
        <button
          type="button"
          onClick={onExit}
          className="text-slate-500 hover:text-slate-900 font-bold cursor-pointer whitespace-nowrap"
        >
          ← やめる
        </button>

        <div className="flex-1 h-3.5 rounded-full bg-slate-200/90 overflow-hidden shadow-inner">
          <div
            className="h-full rounded-full bg-sky-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center gap-3 tabular-nums shrink-0">
          {combo >= 2 && (
            <span
              key={combo}
              className="animate-combo-pop inline-flex items-center gap-1 text-amber-600 font-extrabold text-xs"
            >
              <Flame className="h-4 w-4 fill-amber-500 text-amber-500" />
              {combo}連続
            </span>
          )}
          <span className="font-mono text-xs font-bold text-slate-600">
            {index + 1} / {questions.length}
          </span>
        </div>
      </div>

      {/* Tactile Question Card */}
      <div className="game-card rounded-3xl border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500 mb-4">
          <span>
            {direction === 'en-to-ja' ? '英語（英 → 日）' : '日本語（日 → 英）'}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {current.grade}年
            <span className="mx-1.5" aria-hidden="true">·</span>
            {formatProgramLabel(current.program)}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {current.unit}
            {current.important ? ' · 重要 *' : ''}
          </span>
          <span className="text-slate-400">キー 1〜4 で選択</span>
        </div>

        <div className="min-h-[128px] flex flex-col items-center justify-center text-center gap-4 py-3">
          {direction === 'en-to-ja' ? (
            <>
              <div className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                {current.term}
              </div>
              <AudioButton text={current.spoken} label="発音をきく" showSlow size="sm" />
            </>
          ) : (
            <>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug max-w-xl">
                {current.meaning}
              </div>
              <div className="text-xs font-bold text-slate-500">品詞: {current.pos}</div>
            </>
          )}
        </div>

        {/* Frozen Tactile Options Grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {options.map((opt, idx) => {
            const isPicked = selectedId === opt.id;
            const isRight = opt.id === current.id;

            let btnStyle =
              'border-2 border-slate-200 border-b-4 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50/70 active:border-b-2';
            if (isAnswered) {
              if (isRight) {
                btnStyle = 'border-2 border-emerald-500 border-b-4 bg-emerald-50 text-emerald-950';
              } else if (isPicked && !isRight) {
                btnStyle = 'border-2 border-rose-500 border-b-4 bg-rose-50 text-rose-950';
              } else {
                btnStyle = 'border-2 border-slate-100 border-b-2 bg-slate-50 text-slate-400 opacity-65';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelect(opt)}
                className={`group flex items-start gap-3 rounded-2xl px-4 py-4 text-left transition-colors min-h-[64px] cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${btnStyle}`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-500 mt-0.5">
                  {idx + 1}
                </span>
                <span className="flex-1 text-sm sm:text-base font-bold leading-snug">
                  {direction === 'en-to-ja' ? opt.fullMeaning : opt.term}
                </span>
                {isAnswered && isRight && (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                {isAnswered && isPicked && !isRight && (
                  <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Celebratory Feedback Bar */}
        {isAnswered && (
          <div
            className={`mt-6 rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pop-in ${
              isCurrentCorrect
                ? 'border-emerald-200 bg-emerald-50/80'
                : 'border-rose-200 bg-rose-50/80'
            }`}
          >
            <div className="space-y-1">
              <div
                className={`inline-flex items-center gap-2 text-sm font-extrabold ${
                  isCurrentCorrect ? 'text-emerald-800' : 'text-rose-800'
                }`}
              >
                {isCurrentCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    <span>やったね！正解！</span>
                    <span className="font-mono text-xs text-emerald-700">+{lastXpGain} XP</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-600" />
                    <span>おしい！正解は「{direction === 'en-to-ja' ? current.fullMeaning : current.term}」</span>
                  </>
                )}
              </div>
              <div className="text-xs font-medium text-slate-600">
                {current.term} ＝ {current.fullMeaning}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className={`game-btn-press inline-flex items-center justify-center gap-2 rounded-xl border-b-4 px-5 py-2.5 text-sm font-bold text-white active:border-b-2 cursor-pointer whitespace-nowrap shrink-0 ${
                isCurrentCorrect
                  ? 'border-emerald-700 bg-emerald-500 hover:bg-emerald-400'
                  : 'border-rose-700 bg-rose-500 hover:bg-rose-400'
              }`}
            >
              {index + 1 >= questions.length ? '結果を見る' : '次の問題'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
