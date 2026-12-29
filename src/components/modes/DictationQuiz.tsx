import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Flame, Headphones, XCircle } from 'lucide-react';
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

interface DictationQuizProps {
  questions: VocabItem[];
  onAnswer: (wordId: string, isCorrect: boolean, combo: number) => void;
  onFinish: (result: SessionResult) => void;
  onExit: () => void;
}

export const DictationQuiz: React.FC<DictationQuizProps> = ({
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
  const [showMeaningHint, setShowMeaningHint] = useState(false);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = questions[index];

  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(() => {
      speakEnglish(current.spoken);
    }, 220);
    inputRef.current?.focus();
    return () => window.clearTimeout(timer);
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
        setCombo(nextCombo);
        setBestCombo((b) => Math.max(b, nextCombo));
        setCorrectCount((c) => c + 1);
        setXpEarned((x) => x + 14 + Math.min(nextCombo - 1, 5) * 3);
        playCorrectSound(nextCombo);
        onAnswer(current.id, true, nextCombo);
      } else {
        setCombo(0);
        setXpEarned((x) => x + 2);
        setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
        playWrongSound();
        onAnswer(current.id, false, 0);
      }
    },
    [combo, current, input, onAnswer, submitted]
  );

  const handleSkip = () => {
    if (!current || submitted) return;
    setSubmitted(true);
    setIsCorrect(false);
    setCombo(0);
    setXpEarned((x) => x + 1);
    setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
    playWrongSound();
    onAnswer(current.id, false, 0);
  };

  const handleNext = useCallback(() => {
    if (index + 1 >= questions.length) {
      onFinish({
        mode: 'dictation',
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
    setShowMeaningHint(false);
  }, [bestCombo, correctCount, index, missedIds, onFinish, questions.length, xpEarned]);

  if (!current) return null;

  const progressPct = Math.round(((index + (submitted ? 1 : 0)) / questions.length) * 100);
  const canonical = getCanonicalSpelling(current);
  const diff = submitted ? computeCharDiff(canonical, input) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-pop-in">
      <div className="flex items-center justify-between gap-4 text-sm">
        <button
          type="button"
          onClick={onExit}
          className="text-slate-500 hover:text-slate-900 font-bold cursor-pointer whitespace-nowrap"
        >
          ← やめる
        </button>

        <div className="flex-1 h-3.5 rounded-full bg-slate-200/90 overflow-hidden shadow-inner">
          <div className="h-full rounded-full bg-indigo-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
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

      <div className="game-card rounded-3xl border-indigo-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-4">
          <span className="inline-flex items-center gap-1.5">
            <Headphones className="h-3.5 w-3.5 text-sky-600" />
            リスニング書き取り
            <span className="mx-1" aria-hidden="true">·</span>
            {formatProgramLabel(current.program)}
            <span className="mx-1" aria-hidden="true">·</span>
            {current.unit}
          </span>
          <span>音をきいて英語を入力</span>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-100 py-8 px-4 flex flex-col items-center justify-center gap-4 text-center">
          <AudioButton text={current.spoken} label="もういちど聞く" showSlow size="lg" variant="primary" />

          <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
            <button
              type="button"
              onClick={() => setShowPatternHint(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-sky-700 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              {showPatternHint ? '文字数ヒント表示中' : '文字数ヒント'}
            </button>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => setShowMeaningHint(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-sky-700 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              {showMeaningHint ? '意味ヒント表示中' : '日本語の意味を見る'}
            </button>
          </div>

          {(showPatternHint || showMeaningHint) && (
            <div className="space-y-1.5 pt-1">
              {showPatternHint && (
                <div className="font-mono text-base font-semibold tracking-widest text-sky-700">
                  {buildLetterPatternHint(current)}
                </div>
              )}
              {showMeaningHint && (
                <div className="text-sm text-slate-700">{current.fullMeaning}</div>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              ref={inputRef}
              type="text"
              value={input}
              disabled={submitted}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              onChange={(e) => setInput(e.target.value)}
              placeholder="聞き取った英単語・表現を入力..."
              className="flex-1 h-12 rounded-xl border-2 border-slate-200 bg-white px-4 font-display text-lg text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
            />
            {!submitted ? (
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="game-btn-press h-12 px-6 rounded-xl border-b-4 border-indigo-700 bg-indigo-500 text-white text-sm font-extrabold hover:bg-indigo-400 active:border-b-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  答えあわせ
                </button>
                <button
                  type="button"
                  onClick={handleSkip}
                  className="game-btn-press h-12 px-4 rounded-xl border-2 border-slate-200 border-b-4 bg-white text-slate-600 text-sm font-bold hover:bg-slate-50 active:border-b-2 cursor-pointer whitespace-nowrap"
                >
                  わからない
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className={`game-btn-press h-12 px-6 rounded-xl border-b-4 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 active:border-b-2 cursor-pointer whitespace-nowrap ${
                  isCorrect
                    ? 'border-emerald-700 bg-emerald-500 hover:bg-emerald-400'
                    : 'border-rose-700 bg-rose-500 hover:bg-rose-400'
                }`}
              >
                {index + 1 >= questions.length ? '結果を見る' : '次の問題'}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>

        {submitted && (
          <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 animate-pop-in">
            <div
              className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                isCorrect ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {isCorrect ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>ナイス・リスニング！正解です</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" />
                  <span>おしい！スペルをチェックしよう</span>
                </>
              )}
            </div>

            {!isCorrect && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                <div className="text-xs text-slate-500 mb-1.5">文字チェック（赤は直しポイント）</div>
                <div className="flex flex-wrap gap-1 font-mono text-lg font-semibold">
                  {diff.map((d, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex min-w-[20px] items-center justify-center rounded px-1 py-0.5 ${
                        d.state === 'match'
                          ? 'bg-emerald-100 text-emerald-800'
                          : d.state === 'miss'
                            ? 'bg-rose-100 text-rose-800 underline decoration-rose-500'
                            : 'bg-amber-100 text-amber-800 line-through'
                      }`}
                    >
                      {d.char === ' ' ? '␣' : d.char}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <span className="font-display text-lg font-bold text-slate-900">{current.term}</span>
              <span className="text-slate-600">{current.fullMeaning}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
