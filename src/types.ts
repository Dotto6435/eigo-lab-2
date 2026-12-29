export type StudyMode = 'choice' | 'dictation' | 'visual' | 'scramble' | 'match' | 'sprint' | 'truefalse';

export type QuizDirection = 'en-to-ja' | 'ja-to-en';

export type WordStatus = 'unseen' | 'learning' | 'review' | 'mastered';

export type VisualStyle = 'scene-to-word' | 'word-to-scene';

export type AppView = 'home' | 'practice' | 'flashcards' | 'progress';

export interface WordProgress {
  wordId: string;
  attempts: number;
  correct: number;
  streak: number;
  lastPracticed: number; // timestamp ms
  status: WordStatus;
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  answered: number;
  correct: number;
}

export interface ModeStat {
  attempts: number;
  correct: number;
  sessions: number;
}

export interface UserStats {
  xp: number;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  bestCombo: number;
  totalAnswered: number;
  totalCorrect: number;
  sprintBest: number;
  words: Record<string, WordProgress>;
  daily: Record<string, DailyActivity>;
  modes: Record<StudyMode, ModeStat>;
  badges: string[];
}

export interface ScopeFilter {
  grade: 1 | 2 | 3 | 'ALL';
  program: string; // 'ALL' | 'PROGRAM1' ... 'READING3'
  unit: string; // 'ALL' | specific unit name
  importantOnly: boolean;
  focusStatus: 'all' | 'weak' | 'unseen' | 'mastered';
}

export interface SessionResult {
  mode: StudyMode;
  total: number;
  correct: number;
  bestCombo: number;
  xpEarned: number;
  missedIds: string[];
  elapsedSec?: number;
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  accent: 'sky' | 'emerald' | 'amber' | 'rose';
}
