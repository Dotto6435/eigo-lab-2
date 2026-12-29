import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Delete, Flame, Keyboard, LayoutGrid, RotateCcw, XCircle } from 'lucide-react';
import { VocabItem } from '../../data/vocabData';
import { SessionResult } from '../../types';
import {
  buildScrambleChunks,
  checkTypingAnswer,
  computeCharDiff,
  formatProgramLabel,
  getCanonicalSpelling,
} from '../../utils/quizHelper';
import { AudioButton } from '../AudioButton';
import { playCorrectSound, playTapSound, playWrongSound, speakEnglish } from '../../utils/audio';

interface ScrambleQuizProps {
  questions: VocabItem[];
  onAnswer: (wordId: string, isCorrect: boolean, combo: number) => void;
  onFinish: (result: SessionResult) => void;
  onExit: () => void;
}

export const ScrambleQuiz: React.FC<ScrambleQuizProps> = ({
  questions,
  onAnswer,
  onFinish,
  onExit,
}) => {
  const [inputMode, setInputMode] = useState<'tiles' | 'typing'>('tiles');
  const [index, setIndex] = useState(0);
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [typed, setTyped] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);

  const current = questions[index];
  const scramble = useMemo(() => (current ? buildScrambleChunks(current) : null), [current]);

  const assembleTiles = () => {
    if (!scramble) return '';
    const parts = pickedIndices.map((i) => scramble.chunks[i]);
    return scramble.isPhrase ? parts.join(' ') : parts.join('');
  };

  const finalize = useCallback(
    (right: boolean) => {
      if (!current) return;
      setSubmitted(true);
      setIsCorrect(right);
      if (right) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setBestCombo((b) => Math.max(b, nextCombo));
        setCorrectCount((c) => c + 1);
        setXpEarned((x) => x + 12 + Math.min(nextCombo - 1, 5) * 3);
        playCorrectSound(nextCombo);
        onAnswer(current.id, true, nextCombo);
      } else {
        setCombo(0);
        setXpEarned((x) => x + 2);
        setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
        playWrongSound();
        onAnswer(current.id, false, 0);
      }
      speakEnglish(current.spoken);
    },
    [combo, current, onAnswer]
  );

  const handleCheckTiles = () => {
    if (!scramble || !current || submitted) return;
    const built = assembleTiles().toLowerCase();
    const expected = scramble.target.toLowerCase();
    finalize(built === expected);
  };

  const handleCheckTyping = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!current || submitted) return;
    finalize(checkTypingAnswer(current, typed));
  };

  const handleTapTile = (tileIdx: number) => {
    if (submitted || pickedIndices.includes(tileIdx)) return;
    playTapSound();
    const next = [...pickedIndices, tileIdx];
    setPickedIndices(next);
  };

  const handleRemovePicked = (pos: number) => {
    if (submitted) return;
    playTapSound();
    setPickedIndices((prev) => prev.filter((_, i) => i !== pos));
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      onFinish({
        mode: 'scramble',
        total: questions.length,
        correct: correctCount,
        bestCombo,
        xpEarned: xpEarned + 25,
        missedIds,
      });
      return;
    }
    setIndex((i) => i + 1);
    setPickedIndices([]);
    setTyped('');
    setSubmitted(false);
    setIsCorrect(false);
  };

  useEffect(() => {
    setPickedIndices([]);
    setTyped('');
  }, [inputMode]);

  if (!current || !scramble) return null;

  const progressPct = Math.round(((index + (submitted ? 1 : 0)) / questions.length) * 100);
  const canonical = getCanonicalSpelling(current);
  const diff = submitted && inputMode === 'typing' ? computeCharDiff(canonical, typed) : [];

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
          <div className="h-full rounded-full bg-amber-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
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

      <div className="game-card rounded-3xl border-amber-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <span className="text-xs text-slate-500">
            スペル＆記述チャレンジ
            <span className="mx-1.5" aria-hidden="true">·</span>
            {formatProgramLabel(current.program)}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {current.unit}
          </span>

          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setInputMode('tiles')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                inputMode === 'tiles' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              並べ替え
            </button>
            <button
              type="button"
              onClick={() => setInputMode('typing')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                inputMode === 'typing' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" />
              自由記述
            </button>
          </div>
        </div>

        <div className="text-center py-4 space-y-2">
          <div className="text-xs text-slate-500">品詞: {current.pos}</div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
            {current.meaning}
          </div>
          <div className="pt-1">
            <AudioButton text={current.spoken} label="発音ヒント" showSlow size="sm" />
          </div>
        </div>

        {inputMode === 'tiles' ? (
          <div className="mt-5 space-y-4">
            {/* Answer slot tray */}
            <div className="min-h-[68px] rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/80 px-4 py-3 flex flex-wrap items-center justify-center gap-2">
              {pickedIndices.length === 0 ? (
                <span className="text-sm text-slate-400">
                  下のブロックをタップして{scramble.isPhrase ? '表現' : 'スペル'}を組み立てよう
                </span>
              ) : (
                pickedIndices.map((tileIdx, pos) => (
                  <button
                    key={`${tileIdx}-${pos}`}
                    type="button"
                    disabled={submitted}
                    onClick={() => handleRemovePicked(pos)}
                    className={`font-display font-semibold rounded-lg border-2 px-3 py-1.5 text-lg transition-all cursor-pointer disabled:cursor-default ${
                      submitted
                        ? isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                          : 'border-rose-400 bg-rose-50 text-rose-900'
                        : 'border-sky-400 bg-white text-sky-900 hover:bg-sky-50'
                    }`}
                  >
                    {scramble.chunks[tileIdx]}
                  </button>
                ))
              )}
            </div>

            {/* Available tiles */}
            <div className="flex flex-wrap items-center justify-center gap-2 py-2">
              {scramble.chunks.map((chunk, tileIdx) => {
                const used = pickedIndices.includes(tileIdx);
                return (
                  <button
                    key={tileIdx}
                    type="button"
                    disabled={used || submitted}
                    onClick={() => handleTapTile(tileIdx)}
                    className={`min-w-[46px] h-12 px-3.5 rounded-xl border-2 font-display text-lg font-extrabold transition-all cursor-pointer disabled:cursor-default ${
                      used
                        ? 'border-slate-100 bg-slate-100 text-transparent'
                        : 'border-amber-300 border-b-4 bg-amber-50 text-amber-950 hover:bg-amber-100 hover:border-amber-400 active:border-b-2 active:translate-y-[1px]'
                    }`}
                  >
                    {chunk}
                  </button>
                );
              })}
            </div>

            {!submitted ? (
              <div className="flex items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPickedIndices((prev) => prev.slice(0, -1))}
                  disabled={pickedIndices.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <Delete className="h-4 w-4" />
                  1つ戻す
                </button>
                <button
                  type="button"
                  onClick={() => setPickedIndices([])}
                  disabled={pickedIndices.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  やり直し
                </button>
                <button
                  type="button"
                  onClick={handleCheckTiles}
                  disabled={pickedIndices.length !== scramble.chunks.length}
                  className="game-btn-press inline-flex items-center gap-2 rounded-xl border-b-4 border-amber-700 bg-amber-500 px-6 py-2.5 text-sm font-extrabold text-white hover:bg-amber-400 active:border-b-2 disabled:opacity-40 cursor-pointer"
                >
                  答えあわせ
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <form onSubmit={handleCheckTyping} className="mt-5 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={typed}
              disabled={submitted}
              autoFocus
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="英語のスペルを入力..."
              className="flex-1 h-12 rounded-xl border-2 border-slate-200 bg-white px-4 font-display text-lg text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
            />
            {!submitted && (
              <button
                type="submit"
                disabled={!typed.trim()}
                className="h-12 px-6 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                答えあわせ
              </button>
            )}
          </form>
        )}

        {submitted && (
          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pop-in">
            <div className="space-y-2">
              <div
                className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                  isCorrect ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>正解！スペルもばっちりです</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" />
                    <span>正解は「{current.term}」</span>
                  </>
                )}
              </div>

              {!isCorrect && inputMode === 'typing' && diff.length > 0 && (
                <div className="flex flex-wrap gap-1 font-mono text-sm font-semibold">
                  {diff.map((d, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex min-w-[18px] justify-center rounded px-1 ${
                        d.state === 'match'
                          ? 'bg-emerald-100 text-emerald-800'
                          : d.state === 'miss'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800 line-through'
                      }`}
                    >
                      {d.char === ' ' ? '␣' : d.char}
                    </span>
                  ))}
                </div>
              )}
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
