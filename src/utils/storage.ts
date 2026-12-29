import { BadgeDef, StudyMode, UserStats, WordProgress, WordStatus } from '../types';
import { VOCAB_ITEMS } from '../data/vocabData';

const STORAGE_KEY = 'eigo_lab_2_stats_v1';

export const BADGE_DEFS: BadgeDef[] = [
  { id: 'first-step', title: 'はじめの一歩', description: '初めて問題を解いた', accent: 'sky' },
  { id: 'combo-5', title: '5連続正解', description: 'リズムよく5問連続で正解', accent: 'amber' },
  { id: 'combo-10', title: 'コンボマスター', description: '10問連続正解を達成', accent: 'amber' },
  { id: 'listener', title: 'リスニング名人', description: '書き取りモードで10問正解', accent: 'sky' },
  { id: 'spelling-master', title: 'スペル達人', description: '日本語→英語記述で10問正解', accent: 'emerald' },
  { id: 'matcher', title: 'スピードペア', description: 'ペアマッチを3回クリア', accent: 'emerald' },
  { id: 'sprinter', title: 'スプリンター', description: 'タイムアタックで15問以上正解', accent: 'amber' },
  { id: 'master-20', title: '20語マスター', description: '20語を習得済みにした', accent: 'emerald' },
  { id: 'master-100', title: '100語マスター', description: '100語を習得済みにした', accent: 'amber' },
  { id: 'p1-clear', title: 'PROGRAM 1 制覇', description: '2年PROGRAM1の単語をすべて学習', accent: 'sky' },
];

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getTodayKey(d);
}

export function createEmptyStats(): UserStats {
  return {
    xp: 0,
    streakDays: 0,
    lastStudyDate: '',
    bestCombo: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    sprintBest: 0,
    words: {},
    daily: {},
    modes: {
      choice: { attempts: 0, correct: 0, sessions: 0 },
      dictation: { attempts: 0, correct: 0, sessions: 0 },
      spelling: { attempts: 0, correct: 0, sessions: 0 },
      scramble: { attempts: 0, correct: 0, sessions: 0 },
      match: { attempts: 0, correct: 0, sessions: 0 },
      sprint: { attempts: 0, correct: 0, sessions: 0 },
      truefalse: { attempts: 0, correct: 0, sessions: 0 },
    },
    badges: [],
  };
}

export function loadStats(): UserStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw) as Partial<UserStats>;
    const empty = createEmptyStats();
    return {
      ...empty,
      ...parsed,
      sprintBest: parsed.sprintBest ?? 0,
      words: parsed.words ?? {},
      daily: parsed.daily ?? {},
      modes: {
        choice: parsed.modes?.choice ?? empty.modes.choice,
        dictation: parsed.modes?.dictation ?? empty.modes.dictation,
        spelling: parsed.modes?.spelling ?? (parsed.modes as { visual?: typeof empty.modes.spelling } | undefined)?.visual ?? empty.modes.spelling,
        scramble: parsed.modes?.scramble ?? empty.modes.scramble,
        match: parsed.modes?.match ?? empty.modes.match,
        sprint: parsed.modes?.sprint ?? empty.modes.sprint,
        truefalse: parsed.modes?.truefalse ?? empty.modes.truefalse,
      },
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
    };
  } catch {
    return createEmptyStats();
  }
}

export function saveStats(stats: UserStats) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore quota errors
  }
}

function computeStatus(prev: WordProgress | undefined, isCorrect: boolean, explicit?: WordStatus): WordStatus {
  if (explicit) return explicit;
  const streak = isCorrect ? (prev?.streak ?? 0) + 1 : 0;
  const correct = (prev?.correct ?? 0) + (isCorrect ? 1 : 0);
  if (isCorrect && (streak >= 2 || correct >= 3)) return 'mastered';
  if (!isCorrect) return 'review';
  return 'learning';
}

function evaluateBadges(stats: UserStats): string[] {
  const earned = new Set(stats.badges);
  const masteredCount = Object.values(stats.words).filter((w) => w.status === 'mastered').length;

  if (stats.totalAnswered >= 1) earned.add('first-step');
  if (stats.bestCombo >= 5) earned.add('combo-5');
  if (stats.bestCombo >= 10) earned.add('combo-10');
  if (stats.modes.dictation.correct >= 10) earned.add('listener');
  if (stats.modes.spelling.correct >= 10) earned.add('spelling-master');
  if (stats.modes.match.sessions >= 3) earned.add('matcher');
  if (stats.sprintBest >= 15) earned.add('sprinter');
  if (masteredCount >= 20) earned.add('master-20');
  if (masteredCount >= 100) earned.add('master-100');

  const p1Words = VOCAB_ITEMS.filter((v) => v.grade === 2 && v.program === 'PROGRAM1');
  if (p1Words.length > 0 && p1Words.every((v) => stats.words[v.id]?.attempts > 0)) {
    earned.add('p1-clear');
  }

  return Array.from(earned);
}

export function recordWordAnswer(
  prevStats: UserStats,
  wordId: string,
  mode: StudyMode,
  isCorrect: boolean,
  currentCombo = 1,
  explicitStatus?: WordStatus
): UserStats {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();

  const prevWord = prevStats.words[wordId];
  const nextStreak = isCorrect ? (prevWord?.streak ?? 0) + 1 : 0;
  const nextWord: WordProgress = {
    wordId,
    attempts: (prevWord?.attempts ?? 0) + 1,
    correct: (prevWord?.correct ?? 0) + (isCorrect ? 1 : 0),
    streak: nextStreak,
    lastPracticed: Date.now(),
    status: computeStatus(prevWord, isCorrect, explicitStatus),
  };

  let nextStreakDays = prevStats.streakDays;
  if (prevStats.lastStudyDate === today) {
    nextStreakDays = Math.max(1, prevStats.streakDays);
  } else if (prevStats.lastStudyDate === yesterday) {
    nextStreakDays = prevStats.streakDays + 1;
  } else {
    nextStreakDays = 1;
  }

  const prevDaily = prevStats.daily[today] ?? { date: today, answered: 0, correct: 0 };
  const prevMode = prevStats.modes[mode];

  const xpGain = isCorrect ? 10 + Math.min(currentCombo - 1, 5) * 3 : 2;

  const updated: UserStats = {
    ...prevStats,
    xp: prevStats.xp + xpGain,
    streakDays: nextStreakDays,
    lastStudyDate: today,
    bestCombo: Math.max(prevStats.bestCombo, isCorrect ? currentCombo : 0),
    totalAnswered: prevStats.totalAnswered + 1,
    totalCorrect: prevStats.totalCorrect + (isCorrect ? 1 : 0),
    words: {
      ...prevStats.words,
      [wordId]: nextWord,
    },
    daily: {
      ...prevStats.daily,
      [today]: {
        date: today,
        answered: prevDaily.answered + 1,
        correct: prevDaily.correct + (isCorrect ? 1 : 0),
      },
    },
    modes: {
      ...prevStats.modes,
      [mode]: {
        ...prevMode,
        attempts: prevMode.attempts + 1,
        correct: prevMode.correct + (isCorrect ? 1 : 0),
      },
    },
  };

  updated.badges = evaluateBadges(updated);
  saveStats(updated);
  return updated;
}

export function recordSessionComplete(
  prevStats: UserStats,
  mode: StudyMode,
  scoreForBest?: number
): UserStats {
  const prevMode = prevStats.modes[mode];
  const updated: UserStats = {
    ...prevStats,
    xp: prevStats.xp + 25,
    sprintBest:
      mode === 'sprint' && typeof scoreForBest === 'number'
        ? Math.max(prevStats.sprintBest ?? 0, scoreForBest)
        : prevStats.sprintBest ?? 0,
    modes: {
      ...prevStats.modes,
      [mode]: {
        ...prevMode,
        sessions: prevMode.sessions + 1,
      },
    },
  };
  updated.badges = evaluateBadges(updated);
  saveStats(updated);
  return updated;
}

export function rateFlashcard(
  prevStats: UserStats,
  wordId: string,
  rating: 'mastered' | 'learning' | 'review'
): UserStats {
  const isCorrect = rating === 'mastered';
  return recordWordAnswer(prevStats, wordId, 'choice', isCorrect, 1, rating);
}

export function resetAllStats(): UserStats {
  const empty = createEmptyStats();
  saveStats(empty);
  return empty;
}

export function getRankInfo(xp: number): { level: number; title: string; nextXp: number; currentBase: number } {
  const tiers = [
    { min: 0, title: 'ルーキー' },
    { min: 150, title: 'チャレンジャー' },
    { min: 400, title: 'ワード探索者' },
    { min: 800, title: 'リスニング使い' },
    { min: 1400, title: 'スペル職人' },
    { min: 2200, title: 'Eigo エース' },
    { min: 3500, title: 'グランドマスター' },
  ];
  let idx = 0;
  for (let i = 0; i < tiers.length; i++) {
    if (xp >= tiers[i].min) idx = i;
  }
  const currentBase = tiers[idx].min;
  const nextXp = tiers[idx + 1]?.min ?? currentBase + 1000;
  return {
    level: idx + 1,
    title: tiers[idx].title,
    nextXp,
    currentBase,
  };
}

export function getLast7DaysData(stats: UserStats): Array<{ label: string; date: string; answered: number; correct: number; accuracy: number }> {
  const rows: Array<{ label: string; date: string; answered: number; correct: number; accuracy: number }> = [];
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = getTodayKey(d);
    const rec = stats.daily[key];
    const answered = rec?.answered ?? 0;
    const correct = rec?.correct ?? 0;
    rows.push({
      label: `${d.getMonth() + 1}/${d.getDate()}(${weekdays[d.getDay()]})`,
      date: key,
      answered,
      correct,
      accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    });
  }
  return rows;
}
