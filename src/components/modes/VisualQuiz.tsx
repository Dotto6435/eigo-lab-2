import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, Image as ImageIcon, Loader2, XCircle } from 'lucide-react';
import { VocabItem } from '../../data/vocabData';
import { SessionResult, VisualStyle } from '../../types';
import { formatProgramLabel, pickDistractors, shuffle } from '../../utils/quizHelper';
import { getVisualScene } from '../../data/visualScenes';
import { preloadVocabPhotos } from '../../utils/wikiImage';
import { VisualSceneCard } from '../VisualSceneCard';
import { AudioButton } from '../AudioButton';
import { playCorrectSound, playWrongSound, speakEnglish } from '../../utils/audio';

interface VisualQuizProps {
  questions: VocabItem[];
  pool: VocabItem[];
  styleMode: VisualStyle;
  onStyleChange: (next: VisualStyle) => void;
  onAnswer: (wordId: string, isCorrect: boolean, combo: number) => void;
  onFinish: (result: SessionResult) => void;
  onExit: () => void;
}

export const VisualQuiz: React.FC<VisualQuizProps> = ({
  questions,
  pool,
  styleMode,
  onStyleChange,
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
  const [initialReady, setInitialReady] = useState(false);

  // Pre-compute ALL rounds' options upfront so every upcoming question's images can preload ahead of time!
  const allRoundsOptions = useMemo(() => {
    return questions.map((target) => {
      const targetScene = getVisualScene(target);
      const candidates = pool.filter((v) => {
        if (v.id === target.id) return false;
        const sc = getVisualScene(v);
        return !(sc.icon === targetScene.icon && sc.label === targetScene.label);
      });
      const picked = pickDistractors(target, candidates.length >= 3 ? candidates : pool, 3);
      return shuffle([target, ...picked]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  const current = questions[index];
  const options = allRoundsOptions[index] ?? [];

  // Preload first round immediately (max 1800ms gate so Question 1 shows photo & prompt together!)
  useEffect(() => {
    if (questions.length === 0) {
      setInitialReady(true);
      return;
    }

    let cancelled = false;
    const firstBatch: VocabItem[] = [];
    for (let i = 0; i < Math.min(2, questions.length); i++) {
      firstBatch.push(questions[i]);
      (allRoundsOptions[i] ?? []).forEach((o) => firstBatch.push(o));
    }

    const timeout = window.setTimeout(() => {
      if (!cancelled) setInitialReady(true);
    }, 1800);

    preloadVocabPhotos(firstBatch).finally(() => {
      if (!cancelled) {
        window.clearTimeout(timeout);
        setInitialReady(true);
      }
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [allRoundsOptions, questions]);

  // Continuously preload upcoming rounds (index + 1 .. index + 4) in the background while user thinks!
  useEffect(() => {
    if (!initialReady) return;
    const upcoming: VocabItem[] = [];
    for (let i = index + 1; i < Math.min(questions.length, index + 5); i++) {
      upcoming.push(questions[i]);
      (allRoundsOptions[i] ?? []).forEach((o) => upcoming.push(o));
    }
    if (upcoming.length > 0) {
      preloadVocabPhotos(upcoming);
    }
  }, [allRoundsOptions, index, initialReady, questions]);

  useEffect(() => {
    if (initialReady && current && styleMode === 'word-to-scene') {
      speakEnglish(current.spoken);
    }
  }, [current, initialReady, styleMode]);

  const handleSelect = useCallback(
    (choice: VocabItem) => {
      if (!current || selectedId !== null) return;
      setSelectedId(choice.id);
      const isCorrect = choice.id === current.id;

      if (isCorrect) {
        const nextCombo = combo + 1;
        const gained = 12 + Math.min(nextCombo - 1, 5) * 3;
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

      if (styleMode === 'scene-to-word') {
        speakEnglish(current.spoken);
      }
    },
    [combo, current, onAnswer, selectedId, styleMode]
  );

  const handleNext = useCallback(() => {
    if (index + 1 >= questions.length) {
      onFinish({
        mode: 'visual',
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

  if (!current) return null;

  const progressPct = Math.round(((index + (selectedId ? 1 : 0)) / questions.length) * 100);
  const isAnswered = selectedId !== null;
  const isCurrentCorrect = selectedId === current.id;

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
          <div className="h-full rounded-full bg-emerald-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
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

      <div className="game-card rounded-3xl border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
            イメージ選択
            <span className="mx-1" aria-hidden="true">·</span>
            {current.grade}年
            <span className="mx-1" aria-hidden="true">·</span>
            {formatProgramLabel(current.program)}
            <span className="mx-1" aria-hidden="true">·</span>
            {current.unit}
          </span>

          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => onStyleChange('scene-to-word')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                styleMode === 'scene-to-word' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              写真→英語
            </button>
            <button
              type="button"
              onClick={() => onStyleChange('word-to-scene')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                styleMode === 'word-to-scene' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              英語→写真
            </button>
          </div>
        </div>

        {!initialReady ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            <span className="text-sm font-medium">写真を先読み中...</span>
          </div>
        ) : styleMode === 'scene-to-word' ? (
          <>
            <VisualSceneCard
              key={current.id}
              item={current}
              size="lg"
              showHint
              className="mx-auto max-w-md"
            />
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {options.map((opt, idx) => {
                const isPicked = selectedId === opt.id;
                const isRight = opt.id === current.id;
                let btnStyle =
                  'border-2 border-slate-200 border-b-4 bg-white text-slate-900 hover:border-emerald-400 hover:bg-emerald-50/60 active:border-b-2';
                if (isAnswered) {
                  if (isRight) btnStyle = 'border-2 border-emerald-500 border-b-4 bg-emerald-50 text-emerald-950';
                  else if (isPicked && !isRight) btnStyle = 'border-2 border-rose-500 border-b-4 bg-rose-50 text-rose-950';
                  else btnStyle = 'border-2 border-slate-100 border-b-2 bg-slate-50 text-slate-400 opacity-65';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelect(opt)}
                    className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-4 text-left transition-colors cursor-pointer disabled:cursor-default ${btnStyle}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs text-slate-400">{idx + 1}</span>
                      <span className="font-display text-lg font-semibold truncate">{opt.term}</span>
                    </div>
                    {isAnswered && isRight && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />}
                    {isAnswered && isPicked && !isRight && <XCircle className="h-5 w-5 text-rose-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <div className="py-5 text-center space-y-3">
              <div className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                {current.term}
              </div>
              <AudioButton text={current.spoken} label="発音をきく" showSlow size="sm" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3.5">
              {options.map((opt) => {
                const isPicked = selectedId === opt.id;
                const isRight = opt.id === current.id;
                let ringClass = 'ring-0 hover:ring-2 hover:ring-emerald-400';
                if (isAnswered) {
                  if (isRight) ringClass = 'ring-3 ring-emerald-500';
                  else if (isPicked && !isRight) ringClass = 'ring-3 ring-rose-500';
                  else ringClass = 'opacity-45';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelect(opt)}
                    className={`relative rounded-xl transition-opacity cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${ringClass}`}
                  >
                    <VisualSceneCard key={`${current.id}-${opt.id}`} item={opt} size="md" showHint />
                    {isAnswered && isRight && (
                      <span className="absolute top-2 right-2 rounded-full bg-white p-0.5 shadow">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      </span>
                    )}
                    {isAnswered && isPicked && !isRight && (
                      <span className="absolute top-2 right-2 rounded-full bg-white p-0.5 shadow">
                        <XCircle className="h-5 w-5 text-rose-600" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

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
                    <span>バッチリ！正解！</span>
                    <span className="font-mono text-xs text-emerald-700">+{lastXpGain} XP</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-600" />
                    <span>おしい！正解は「{current.term}」</span>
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
