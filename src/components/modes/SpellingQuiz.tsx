import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Flame, Headphones, PenLine, XCircle } from 'lucide-react';
import { VocabItem } from '../../data/vocabData';
import { SessionResult } from '../../types';
import {
  buildLetterPatternHint,
  checkTypingAnswer,
  computeCharDiff,
  formatProgramLabel,
  getCanonicalSpelling,
} from '../../utils/quizHelper';
import { AudioButton } from '../AudioButton';
import { playCorrectSound, playWrongSound, speakEnglish } from '../../utils/audio';

interface SpellingQuizProps {
  questions: VocabItem[];
  onAnswer: (wordId: string, isCorrect: boolean, combo: number) => void;
  onFinish: (result: SessionResult) => void;
  onExit: () => void;
}

export const SpellingQuiz: React.FC<SpellingQuizProps> = ({
  questions,
  onAnswer,
  onFinish,
  onExit,
}) => {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showPatternHint, setShowPatternHint] = useState(false);
  const [usedAudioHint, setUsedAudioHint] = useState(false);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [lastXpGain, setLastXpGain] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = questions[index];

  useEffect(() => {
    if (!current) return;
    inputRef.current?.focus();
  }, [current]);

  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!current || submitted) return;
      const right = checkTypingAnswer(current, input);
      setSubmitted(true);
      setIsCorrect(right);

      if (right) {
        const nextCombo = combo + 1;
        const gained = 14 + Math.min(nextCombo - 1, 5) * 3;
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

      speakEnglish(current.spoken);
    },
    [combo, current, input, onAnswer, submitted]
  );

  const handleSkip = () => {
    if (!current || submitted) return;
    setSubmitted(true);
    setIsCorrect(false);
    setCombo(0);
    setXpEarned((x) => x + 1);
    setLastXpGain(1);
    setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
    playWrongSound();
    onAnswer(current.id, false, 0);
    speakEnglish(current.spoken);
  };

  const handleNext = useCallback(() => {
    if (index + 1 >= questions.length) {
      onFinish({
        mode: 'spelling',
        total: questions.length,
        correct: correctCount,
        bestCombo,
        xpEarned: xpEarned + 25,
        missedIds,
      });
      return;
    }
    setIndex((i) => i + 1);
    setInput('');
    setSubmitted(false);
    setIsCorrect(false);
    setShowPatternHint(false);
    setUsedAudioHint(false);
  }, [bestCombo, correctCount, index, missedIds, onFinish, questions.length, xpEarned]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (submitted && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, submitted]);

  if (!current) return null;

  const progressPct = Math.round(((index + (submitted ? 1 : 0)) / questions.length) * 100);
  const expected = getCanonicalSpelling(current);
  const diff = submitted && !isCorrect ? computeCharDiff(expected, input) : [];

  return (
    <div className="mx-auto max-w-2xl space-y-5 animate-pop-in">
      {/* Header & Progress */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onExit}
          className="text-sm font-bold text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap"
        >
          ← もどる
        </button>

        <div className="flex items-center gap-3">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-xs font-extrabold text-amber-800 animate-combo-pop tabular-nums">
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              {combo}コンボ
            </span>
          )}
          <span className="font-mono text-sm font-bold text-slate-600 tabular-nums">
            {index + 1} / {questions.length}
          </span>
        </div>
      </div>

      <div className="h-3 w-full rounded-full bg-slate-200/80 overflow-hidden shadow-inner">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Prompt Card */}
      <div className="game-card rounded-3xl border-emerald-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500">
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <PenLine className="h-3.5 w-3.5" />
            日本語→英語記述
          </span>
          <span>
            {current.grade}年 · {formatProgramLabel(current.program)} · {current.unit}
          </span>
        </div>

        {/* Japanese Meaning Prompt */}
        <div className="rounded-2xl border-2 border-emerald-100 bg-emerald-50/50 px-5 py-6 text-center space-y-2">
          <div className="text-xs font-bold text-emerald-700">この意味を英語で書こう</div>
          <div className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
            {current.meaning}
          </div>
          {current.pos && (
            <div className="text-xs font-bold text-slate-500">（{current.pos}）</div>
          )}
        </div>

        {/* Hints before submitting */}
        {!submitted && (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowPatternHint(true)}
              className="game-btn-press inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-amber-300 hover:bg-amber-50/50 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-amber-500" />
              文字数ヒント
            </button>
            <button
              type="button"
              onClick={() => {
                setUsedAudioHint(true);
                speakEnglish(current.spoken);
              }}
              className="game-btn-press inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-sky-300 hover:bg-sky-50/50 cursor-pointer"
            >
              <Headphones className="h-3.5 w-3.5 text-sky-600" />
              {usedAudioHint ? 'もう一度発音をきく' : '発音ヒント'}
            </button>
          </div>
        )}

        {showPatternHint && !submitted && (
          <div className="text-center font-mono text-lg sm:text-xl font-bold tracking-widest text-amber-700 bg-amber-50 border-2 border-amber-200 rounded-xl py-2.5 px-4">
            {buildLetterPatternHint(current)}
          </div>
        )}

        {/* Spelling Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="spelling-input" className="sr-only">
              英単語・表現を入力
            </label>
            <input
              ref={inputRef}
              id="spelling-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={submitted}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="英語のスペルを入力..."
              className={`w-full rounded-2xl border-2 px-4 py-4 text-center font-mono text-xl sm:text-2xl font-bold tracking-wide transition-colors focus:outline-none focus:ring-2 ${
                submitted
                  ? isCorrect
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                    : 'border-rose-400 bg-rose-50 text-rose-900'
                  : 'border-slate-300 bg-slate-50 text-slate-900 focus:border-emerald-500 focus:bg-white focus:ring-emerald-500/20'
              }`}
            />
          </div>

          {!submitted && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="submit"
                disabled={!input.trim()}
                className="game-btn-press inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-8 py-3 text-sm sm:text-base font-extrabold text-white hover:bg-emerald-400 active:border-b-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                こたえ合わせ
              </button>
              <button
                type="button"
                onClick={handleSkip}
                className="game-btn-press rounded-2xl border-2 border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                わからない
              </button>
            </div>
          )}
        </form>

        {/* Feedback Panel */}
        {submitted && (
          <div className="space-y-4 pt-2 border-t-2 border-slate-100 animate-pop-in">
            <div
              className={`rounded-2xl border-2 p-4 ${
                isCorrect
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-rose-200 bg-rose-50/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 font-display text-lg font-extrabold">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      <span className="text-emerald-800">せいかい！ +{lastXpGain} XP</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-rose-600" />
                      <span className="text-rose-800">おしい！正解はこちら</span>
                    </>
                  )}
                </div>
                <AudioButton text={current.spoken} size="sm" label="発音をきく" />
              </div>

              <div className="mt-3 text-center">
                <div className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {current.term}
                </div>
                {expected.toLowerCase() !== current.term.toLowerCase() && (
                  <div className="mt-1 text-xs font-medium text-slate-500">
                    記述の目安：{expected}
                  </div>
                )}
              </div>

              {/* Character-by-character diff when wrong */}
              {!isCorrect && diff.length > 0 && (
                <div className="mt-3 space-y-1.5 text-center">
                  <div className="text-[11px] font-bold text-slate-500">スペルの比較</div>
                  <div className="inline-flex flex-wrap justify-center gap-1 font-mono text-base sm:text-lg font-bold">
                    {diff.map((d, idx) => (
                      <span
                        key={idx}
                        className={`inline-flex h-8 min-w-[22px] items-center justify-center rounded-md px-1 ${
                          d.state === 'match'
                            ? 'bg-emerald-100 text-emerald-800'
                            : d.state === 'miss'
                              ? 'bg-rose-200 text-rose-900 underline decoration-2'
                              : 'bg-amber-100 text-amber-800 line-through'
                        }`}
                      >
                        {d.char === ' ' ? '␣' : d.char}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleNext}
                className="game-btn-press inline-flex items-center gap-2 rounded-2xl border-b-4 border-sky-700 bg-sky-500 px-8 py-3 text-sm sm:text-base font-extrabold text-white hover:bg-sky-400 active:border-b-2 cursor-pointer"
              >
                {index + 1 >= questions.length ? '結果を見る' : 'つぎの問題へ'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
