import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Flame, Timer, Trophy, XCircle } from 'lucide-react';
import { VocabItem } from '../../data/vocabData';
import { SessionResult } from '../../types';
import { formatProgramLabel, pickDistractors, shuffle } from '../../utils/quizHelper';
import { playCorrectSound, playWrongSound, speakEnglish } from '../../utils/audio';

interface SprintQuizProps {
  questions: VocabItem[];
  pool: VocabItem[];
  bestScore: number;
  onAnswer: (wordId: string, isCorrect: boolean, combo: number) => void;
  onFinish: (result: SessionResult) => void;
  onExit: () => void;
}

const INITIAL_TIME = 30;

export const SprintQuiz: React.FC<SprintQuizProps> = ({
  questions,
  pool,
  bestScore,
  onAnswer,
  onFinish,
  onExit,
}) => {
  const [timeLeft, setTimeLeft] = useState(INITIAL_TIME);
  const [cursor, setCursor] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [bonusFlash, setBonusFlash] = useState(false);

  const deck = useMemo(() => shuffle(questions), [questions]);
  const current = deck[cursor % deck.length];
  const finishedRef = useRef(false);

  // Keep options frozen per round so clicking never moves choices
  const options = useMemo(() => {
    if (!current) return [];
    const distractors = pickDistractors(current, pool, 3);
    return shuffle([current, ...distractors]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, current?.id]);

  const finishGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish({
      mode: 'sprint',
      total: Math.max(1, answeredCount),
      correct: correctCount,
      bestCombo,
      xpEarned: xpEarned + 25,
      missedIds,
      elapsedSec: INITIAL_TIME,
    });
  }, [answeredCount, bestCombo, correctCount, missedIds, onFinish, xpEarned]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (timeLeft === 0) {
      finishGame();
    }
  }, [finishGame, timeLeft]);

  const handleSelect = useCallback(
    (opt: VocabItem) => {
      if (!current || selectedId !== null || finishedRef.current) return;
      setSelectedId(opt.id);
      setAnsweredCount((n) => n + 1);
      const isRight = opt.id === current.id;

      if (isRight) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setBestCombo((b) => Math.max(b, nextCombo));
        setCorrectCount((c) => c + 1);
        setXpEarned((x) => x + 10 + Math.min(nextCombo - 1, 5) * 2);
        playCorrectSound(nextCombo);
        onAnswer(current.id, true, nextCombo);

        if (nextCombo % 5 === 0) {
          setTimeLeft((t) => t + 2);
          setBonusFlash(true);
          window.setTimeout(() => setBonusFlash(false), 750);
        }
      } else {
        setCombo(0);
        setXpEarned((x) => x + 1);
        setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
        playWrongSound();
        onAnswer(current.id, false, 0);
      }

      speakEnglish(current.spoken);

      window.setTimeout(() => {
        if (finishedRef.current) return;
        setSelectedId(null);
        setCursor((c) => c + 1);
      }, isRight ? 360 : 720);
    },
    [combo, current, onAnswer, selectedId]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedId !== null) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const opt = options[Number(e.key) - 1];
        if (opt) handleSelect(opt);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelect, options, selectedId]);

  if (!current) return null;

  const timerPct = Math.min(100, Math.round((timeLeft / INITIAL_TIME) * 100));

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-pop-in">
      <div className="flex items-center justify-between gap-4 text-sm">
        <button
          type="button"
          onClick={onExit}
          className="text-slate-500 hover:text-slate-900 font-medium cursor-pointer whitespace-nowrap"
        >
          ← やめる
        </button>

        <div className="flex-1 h-4 rounded-full bg-slate-200/90 overflow-hidden shadow-inner">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              timeLeft <= 7 ? 'bg-rose-500' : timeLeft <= 15 ? 'bg-amber-400' : 'bg-cyan-500'
            }`}
            style={{ width: `${timerPct}%` }}
          />
        </div>

        <div className="flex items-center gap-3 tabular-nums shrink-0">
          {bonusFlash && (
            <span className="animate-combo-pop font-mono text-sm font-extrabold text-emerald-600">+2秒!</span>
          )}
          <span
            className={`inline-flex items-center gap-1 font-mono text-base font-extrabold ${
              timeLeft <= 7 ? 'text-rose-600' : 'text-cyan-700'
            }`}
          >
            <Timer className="h-4 w-4" />
            {timeLeft}s
          </span>
        </div>
      </div>

      <div className="game-card rounded-3xl border-cyan-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-4">
          <span>
            30秒タイムアタック · {current.grade}年 · {formatProgramLabel(current.program)}
          </span>
          <div className="flex items-center gap-3 tabular-nums">
            {combo >= 2 && (
              <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                <Flame className="h-3.5 w-3.5 fill-amber-500" />
                {combo}連続
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              正解 {correctCount}（自己ベスト {bestScore}）
            </span>
          </div>
        </div>

        <div className="py-6 text-center">
          <div className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            {current.term}
          </div>
          <div className="mt-2 text-xs text-slate-400">5連続正解ごとに +2秒ボーナス！</div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {options.map((opt, idx) => {
            const isPicked = selectedId === opt.id;
            const isRight = opt.id === current.id;
            let btnStyle =
              'border-2 border-slate-200 border-b-4 bg-white text-slate-800 hover:border-cyan-400 hover:bg-cyan-50/60 active:border-b-2';
            if (selectedId !== null) {
              if (isRight) btnStyle = 'border-2 border-emerald-500 border-b-4 bg-emerald-50 text-emerald-950';
              else if (isPicked && !isRight) btnStyle = 'border-2 border-rose-500 border-b-4 bg-rose-50 text-rose-950';
              else btnStyle = 'border-2 border-slate-100 border-b-2 bg-slate-50 text-slate-400 opacity-65';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={selectedId !== null}
                onClick={() => handleSelect(opt)}
                className={`flex items-start gap-3 rounded-2xl px-4 py-4 text-left transition-colors min-h-[64px] cursor-pointer disabled:cursor-default ${btnStyle}`}
              >
                <span className="font-mono text-xs font-semibold text-slate-400 mt-0.5 shrink-0">
                  {idx + 1}
                </span>
                <span className="flex-1 text-sm sm:text-base font-medium leading-snug">
                  {opt.fullMeaning}
                </span>
                {selectedId !== null && isRight && (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                {selectedId !== null && isPicked && !isRight && (
                  <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
