import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Flame, Volume2, CheckCircle2 } from 'lucide-react';
import { VocabItem } from '../../data/vocabData';
import { SessionResult } from '../../types';
import { getShortMeaning, pickUnambiguousSet, shuffle } from '../../utils/quizHelper';
import { playCorrectSound, playTapSound, playWrongSound, speakEnglish } from '../../utils/audio';

interface CardEntry {
  uid: string;
  wordId: string;
  side: 'en' | 'ja';
  label: string;
  spoken?: string;
}

interface PairMatchGameProps {
  questions: VocabItem[];
  onAnswer: (wordId: string, isCorrect: boolean, combo: number) => void;
  onFinish: (result: SessionResult) => void;
  onExit: () => void;
}

export const PairMatchGame: React.FC<PairMatchGameProps> = ({
  questions,
  onAnswer,
  onFinish,
  onExit,
}) => {
  const pairItems = useMemo(() => pickUnambiguousSet(questions, 6, questions), [questions]);
  const cards = useMemo<CardEntry[]>(() => {
    const list: CardEntry[] = [];
    for (const item of pairItems) {
      list.push({
        uid: `${item.id}-en`,
        wordId: item.id,
        side: 'en',
        label: item.term,
        spoken: item.spoken,
      });
      list.push({
        uid: `${item.id}-ja`,
        wordId: item.id,
        side: 'ja',
        label: getShortMeaning(item.meaning),
      });
    }
    return shuffle(list);
  }, [pairItems]);

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<[string, string] | null>(null);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleCardClick = (card: CardEntry) => {
    if (matchedIds.includes(card.wordId) || wrongPair) return;

    if (card.side === 'en' && card.spoken) {
      speakEnglish(card.spoken);
    }

    if (selectedUid === null) {
      playTapSound();
      setSelectedUid(card.uid);
      return;
    }

    if (selectedUid === card.uid) {
      setSelectedUid(null);
      return;
    }

    const first = cards.find((c) => c.uid === selectedUid);
    if (!first) {
      setSelectedUid(null);
      return;
    }

    // If user clicks same side twice, switch selection smoothly
    if (first.side === card.side) {
      playTapSound();
      setSelectedUid(card.uid);
      return;
    }

    setAttempts((a) => a + 1);

    if (first.wordId === card.wordId) {
      const nextMatched = [...matchedIds, card.wordId];
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setMatchedIds(nextMatched);
      setSelectedUid(null);
      setXpEarned((x) => x + 12 + Math.min(nextCombo - 1, 4) * 3);
      playCorrectSound(nextCombo);
      onAnswer(card.wordId, true, nextCombo);

      if (nextMatched.length >= pairItems.length) {
        window.setTimeout(() => {
          onFinish({
            mode: 'match',
            total: pairItems.length,
            correct: pairItems.length - missedIds.length,
            bestCombo: Math.max(bestCombo, nextCombo),
            xpEarned: xpEarned + 12 + Math.min(nextCombo - 1, 4) * 3 + 25,
            missedIds,
            elapsedSec,
          });
        }, 420);
      }
    } else {
      setCombo(0);
      setWrongPair([first.uid, card.uid]);
      setMissedIds((prev) => {
        const next = new Set(prev);
        next.add(first.wordId);
        return Array.from(next);
      });
      playWrongSound();
      onAnswer(first.wordId, false, 0);
      window.setTimeout(() => {
        setWrongPair(null);
        setSelectedUid(null);
      }, 480);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-pop-in">
      <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
        <button
          type="button"
          onClick={onExit}
          className="text-slate-500 hover:text-slate-900 font-medium cursor-pointer whitespace-nowrap"
        >
          ← やめる
        </button>

        <div className="flex items-center gap-5 tabular-nums">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 text-amber-600 font-semibold text-xs">
              <Flame className="h-3.5 w-3.5 fill-amber-500" />
              {combo}連続
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 font-mono text-sm text-slate-700">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {matchedIds.length} / {pairItems.length}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-sm text-slate-700">
            <Clock className="h-4 w-4 text-sky-600" />
            {elapsedSec}s
          </span>
          <span className="text-xs text-slate-500">手数 {attempts}</span>
        </div>
      </div>

      <div className="game-card rounded-3xl border-rose-200 bg-white p-5 sm:p-6">
        <div className="mb-5 text-center space-y-1">
          <h2 className="font-display text-2xl font-extrabold text-slate-900">スピード・ペアマッチ</h2>
          <p className="text-xs font-medium text-slate-500">
            英語カード（タップで発音再生）と日本語カードを組み合わせて全部そろえよう
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {cards.map((card) => {
            const isMatched = matchedIds.includes(card.wordId);
            const isSelected = selectedUid === card.uid;
            const isWrong = wrongPair?.includes(card.uid);

            let style =
              card.side === 'en'
                ? 'border-2 border-sky-300 border-b-4 bg-sky-50 text-sky-950 hover:bg-sky-100 active:border-b-2'
                : 'border-2 border-amber-300 border-b-4 bg-amber-50 text-amber-950 hover:bg-amber-100 active:border-b-2';

            if (isMatched) {
              style = 'border-2 border-emerald-300 bg-emerald-50 text-emerald-700 opacity-55 scale-[0.97] cursor-default';
            } else if (isWrong) {
              style = 'border-2 border-rose-500 border-b-4 bg-rose-100 text-rose-900 animate-shake-soft';
            } else if (isSelected) {
              style = 'border-2 border-sky-600 border-b-4 bg-sky-500 text-white shadow-md';
            }

            return (
              <button
                key={card.uid}
                type="button"
                disabled={isMatched}
                onClick={() => handleCardClick(card)}
                className={`relative flex flex-col items-center justify-center rounded-2xl p-3 text-center min-h-[100px] sm:min-h-[112px] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${style}`}
              >
                {card.side === 'en' && !isMatched && (
                  <Volume2 className="absolute top-2 right-2 h-3.5 w-3.5 text-sky-500/80" aria-hidden="true" />
                )}
                <span
                  className={
                    card.side === 'en'
                      ? 'font-display text-base sm:text-lg font-bold leading-snug break-words'
                      : 'text-xs sm:text-sm font-medium leading-snug'
                  }
                >
                  {card.label}
                </span>
                <span className="mt-1.5 text-[10px] text-slate-400">
                  {isMatched ? 'ペア成立' : card.side === 'en' ? '英語' : '日本語'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
