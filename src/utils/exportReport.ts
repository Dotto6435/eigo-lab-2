import { GradeLevel, VOCAB_ITEMS } from '../data/vocabData';
import { UserStats, WordStatus } from '../types';
import { formatProgramLabel } from './quizHelper';

const STATUS_LABELS_JP: Record<WordStatus, string> = {
  unseen: '未学習',
  learning: '学習中',
  review: '要復習',
  mastered: '習得済み',
};

export interface WordRecordRow {
  wordId: string;
  grade: GradeLevel;
  program: string;
  programLabel: string;
  unit: string;
  term: string;
  spoken: string;
  meaning: string;
  status: WordStatus;
  statusLabel: string;
  attempts: number;
  correct: number;
  wrong: number;
  accuracy: number;
  lastPracticedTs: number;
  lastPracticedLabel: string;
}

function formatDateTimeJp(ts: number): string {
  if (!ts) return '-';
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}/${m}/${day} ${hh}:${mm}`;
}

export function buildStudiedWordRows(
  stats: UserStats,
  gradeFilter: GradeLevel | 'ALL'
): WordRecordRow[] {
  const rows: WordRecordRow[] = [];
  for (const item of VOCAB_ITEMS) {
    if (gradeFilter !== 'ALL' && item.grade !== gradeFilter) continue;
    const wp = stats.words[item.id];
    if (!wp || (wp.attempts === 0 && wp.status === 'unseen')) continue;
    const wrong = Math.max(0, wp.attempts - wp.correct);
    const accuracy = wp.attempts > 0 ? Math.round((wp.correct / wp.attempts) * 100) : 0;
    rows.push({
      wordId: item.id,
      grade: item.grade,
      program: item.program,
      programLabel: formatProgramLabel(item.program),
      unit: item.unit,
      term: item.term,
      spoken: item.spoken,
      meaning: item.fullMeaning,
      status: wp.status,
      statusLabel: STATUS_LABELS_JP[wp.status],
      attempts: wp.attempts,
      correct: wp.correct,
      wrong,
      accuracy,
      lastPracticedTs: wp.lastPracticed || 0,
      lastPracticedLabel: wp.lastPracticed ? formatDateTimeJp(wp.lastPracticed) : '-',
    });
  }
  return rows.sort((a, b) => b.lastPracticedTs - a.lastPracticedTs || b.wrong - a.wrong);
}

export function buildMissedWordRows(
  stats: UserStats,
  gradeFilter: GradeLevel | 'ALL'
): WordRecordRow[] {
  return buildStudiedWordRows(stats, gradeFilter)
    .filter((r) => r.wrong > 0 || r.status === 'review')
    .sort((a, b) => b.wrong - a.wrong || a.accuracy - b.accuracy || b.lastPracticedTs - a.lastPracticedTs);
}
