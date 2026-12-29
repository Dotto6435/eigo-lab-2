import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Flame, X, XCircle } from 'lucide-react';
import { VocabItem } from '../../data/vocabData';
import { SessionResult } from '../../types';
import { formatProgramLabel, pickDistractors } from '../../utils/quizHelper';
import { AudioButton } from '../AudioButton';
import { playCorrectSound, playWrongSound, speakEnglish } from '../../utils/audio';

interface TrueFalseQuizProps {
  questions: VocabItem[];
  pool: VocabItem[];
  onAnswer: (wordId: string, isCorrect: boolean, combo: number) => void;
  onFinish: (result: SessionResult) => void;
  onExit: () => void;
}

const QUESTION_SEC = 6;

export const TrueFalseQuiz: React.FC<TrueFalseQuizProps> = ({
  questions,
  pool,
  onAnswer,
  onFinish,
  onExit,
}) => {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null); // true = ○, false = ×
  const [timeLeft, setTimeLeft] = useState(QUESTION_SEC);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);

  const current = questions[index];

  // Generate whether shown meaning is TRUE or FALSE once per question (stable!)
  const challenge = useMemo(() => {
    if (!current) return null;
    const isActuallyTrue = Math.random() < 0.5;
    if (isActuallyTrue) {
      return { shownMeaning: current.fullMeaning, isActuallyTrue: true };
    }
    const distractor = pickDistractors(current, pool, 1)[0];
    return {
      shownMeaning: distractor ? distractor.fullMeaning : current.fullMeaning,
      isActuallyTrue: !distractor || distractor.id === current.id,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, current?.id]);

  useEffect(() => {
    if (current) speakEnglish(current.spoken);
    setTimeLeft(QUESTION_SEC);
  }, [current]);

  const handleJudge = useCallback(
    (guessTrue: boolean) => {
      if (!current || !challenge || picked !== null) return;
      setPicked(guessTrue);
      const isRight = guessTrue === challenge.isActuallyTrue;
      if (isRight) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setBestCombo((b) => Math.max(b, nextCombo));
        setCorrectCount((c) => c + 1);
        setXpEarned((x) => x + 9 + Math.min(nextCombo - 1, 5) * 2);
        playCorrectSound(nextCombo);
        onAnswer(current.id, true, nextCombo);
      } else {
        setCombo(0);
        setXpEarned((x) => x + 1);
        setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
        playWrongSound();
        onAnswer(current.id, false, 0);
      }
    },
    [challenge, combo, current, onAnswer, picked]
  );

  useEffect(() => {
    if (picked !== null || !current) return;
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
  }, [current, picked]);

  useEffect(() => {
    if (timeLeft === 0 && picked === null && challenge) {
      // Timeout counts as wrong
      setPicked(!challenge.isActuallyTrue);
      setCombo(0);
      if (current) {
        setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
        onAnswer(current.id, false, 0);
      }
      playWrongSound();
    }
  }, [challenge, current, onAnswer, picked, timeLeft]);

  const handleNext = useCallback(() => {
    if (index + 1 >= questions.length) {
      onFinish({
        mode: 'truefalse',
        total: questions.length,
        correct: correctCount,
        bestCombo,
        xpEarned: xpEarned + 25,
        missedIds,
      });
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
  }, [bestCombo, correctCount, index, missedIds, onFinish, questions.length, xpEarned]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (picked === null) {
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'o') handleJudge(true);
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'x') handleJudge(false);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleJudge, handleNext, picked]);

  if (!current || !challenge) return null;

  const progressPct = Math.round(((index + (picked !== null ? 1 : 0)) / questions.length) * 100);
  const fusePct = Math.round((timeLeft / QUESTION_SEC) * 100);
  const isAnswered = picked !== null;
  const isCorrect = isAnswered && picked === challenge.isActuallyTrue;

  return (
    <div className="mx-auto max-w-2xl space-y-5 animate-pop-in">
      <div className="flex items-center justify-between gap-4 text-sm">
        <button
          type="button"
          onClick={onExit}
          className="text-slate-500 hover:text-slate-900 font-medium cursor-pointer whitespace-nowrap"
        >
          ← やめる
        </button>
        <div className="flex-1 h-3.5 rounded-full bg-slate-200/90 overflow-hidden shadow-inner">
          <div className="h-full rounded-full bg-violet-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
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

      <div className="game-card rounded-3xl border-violet-200 bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-3">
          <span>
            瞬発◯×クイズ · {current.grade}年 · {formatProgramLabel(current.program)}
          </span>
          <span className={`font-mono tabular-nums ${timeLeft <= 2 ? 'text-rose-600' : 'text-violet-700'}`}>
            残り {timeLeft}秒
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mb-6 shadow-inner">
          <div
            className={`h-full rounded-full transition-all duration-700 ${timeLeft <= 2 ? 'bg-rose-500' : 'bg-violet-500'}`}
            style={{ width: `${isAnswered ? 100 : fusePct}%` }}
          />
        </div>

        <div className="text-center space-y-4 py-4">
          <div className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            {current.term}
          </div>
          <AudioButton text={current.spoken} label="発音" size="sm" />
          <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-slate-50 px-5 py-4">
            <div className="text-xs text-slate-400 mb-1">この意味はあってる？</div>
            <div className="text-lg sm:text-xl font-bold text-slate-900">
              {challenge.shownMeaning}
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <button
            type="button"
            disabled={isAnswered}
            onClick={() => handleJudge(false)}
            className={`game-btn-press flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 py-6 transition-colors cursor-pointer disabled:cursor-default ${
              isAnswered && !challenge.isActuallyTrue
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : isAnswered && picked === false && challenge.isActuallyTrue
                  ? 'border-rose-600 bg-rose-50 text-rose-800'
                  : 'border-rose-300 bg-rose-50/70 text-rose-700 hover:bg-rose-100 active:border-b-2'
            }`}
          >
            <X className="h-8 w-8" strokeWidth={3} />
            <span className="text-sm font-extrabold">ちがう（←）</span>
          </button>

          <button
            type="button"
            disabled={isAnswered}
            onClick={() => handleJudge(true)}
            className={`game-btn-press flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-b-4 py-6 transition-colors cursor-pointer disabled:cursor-default ${
              isAnswered && challenge.isActuallyTrue
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : isAnswered && picked === true && !challenge.isActuallyTrue
                  ? 'border-rose-600 bg-rose-50 text-rose-800'
                  : 'border-emerald-300 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 active:border-b-2'
            }`}
          >
            <Circle className="h-7 w-7" strokeWidth={3} />
            <span className="text-sm font-extrabold">あってる（→）</span>
          </button>
        </div>

        {isAnswered && (
          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pop-in">
            <div className="space-y-1">
              <div
                className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                  isCorrect ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>正解！ナイス判断</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" />
                    <span>{timeLeft === 0 ? '時間切れ！' : 'おしい！'}本当の意味はこちら</span>
                  </>
                )}
              </div>
              <div className="text-sm text-slate-700">
                {current.term} ＝ {current.fullMeaning}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className={`game-btn-press inline-flex items-center justify-center gap-2 rounded-xl border-b-4 px-5 py-2.5 text-sm font-extrabold text-white active:border-b-2 cursor-pointer whitespace-nowrap shrink-0 ${
                isCorrect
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
