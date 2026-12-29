import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Award, ArrowRight, RotateCcw, Flame, Target, BookMarked, BookOpen, BookText, CheckCircle2, Headphones, Keyboard, ListChecks, Search, Volume2 } from 'lucide-react';
import { GRADES, GradeLevel, VOCAB_ITEMS, getProgramsForGrade, isFurtherReadingProgram, isReadingProgram } from '../data/vocabData';
import { StudyMode, UserStats } from '../types';
import { BADGE_DEFS, getLast7DaysData, getRankInfo } from '../utils/storage';
import { formatProgramLabel } from '../utils/quizHelper';
import { buildMissedWordRows, buildStudiedWordRows } from '../utils/exportReport';
import { speakEnglish } from '../utils/audio';

interface ProgressViewProps {
  stats: UserStats;
  onJumpToProgram: (program: string, grade?: GradeLevel | 'ALL') => void;
  onReviewWords: (wordIds: string[], mode: StudyMode) => void;
  onReset: () => void;
}

const MODE_LABELS: Record<StudyMode, string> = {
  choice: '4択クイズ',
  dictation: 'リスニング',
  spelling: '日本語→英語記述',
  scramble: '並べ替え・記述',
  match: 'ペアマッチ',
  sprint: 'タイムアタック',
  truefalse: '瞬発◯×',
};

export const ProgressView: React.FC<ProgressViewProps> = ({
  stats,
  onJumpToProgram,
  onReviewWords,
  onReset,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'ALL'>(2);
  const [wordTab, setWordTab] = useState<'missed' | 'studied'>('missed');
  const [wordSearch, setWordSearch] = useState('');
  const [showAllWords, setShowAllWords] = useState(false);

  const gradeItems = useMemo(
    () =>
      gradeFilter === 'ALL'
        ? VOCAB_ITEMS
        : VOCAB_ITEMS.filter((v) => v.grade === gradeFilter),
    [gradeFilter]
  );

  const summary = useMemo(() => {
    const total = gradeItems.length;
    let mastered = 0;
    let learning = 0;
    let review = 0;
    for (const item of gradeItems) {
      const s = stats.words[item.id]?.status;
      if (s === 'mastered') mastered++;
      else if (s === 'learning') learning++;
      else if (s === 'review') review++;
    }
    const unseen = total - mastered - learning - review;
    const accuracy = stats.totalAnswered > 0 ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100) : 0;
    return { total, mastered, learning, review, unseen, accuracy };
  }, [gradeItems, stats]);

  const rank = getRankInfo(stats.xp);
  const rankPct = Math.min(
    100,
    Math.round(((stats.xp - rank.currentBase) / Math.max(1, rank.nextXp - rank.currentBase)) * 100)
  );

  const programChartData = useMemo(() => {
    const progs = getProgramsForGrade(gradeFilter);
    return progs.map((p) => {
      const items = gradeItems.filter((v) => v.program === p);
      let mastered = 0;
      let learning = 0;
      let review = 0;
      for (const item of items) {
        const s = stats.words[item.id]?.status;
        if (s === 'mastered') mastered++;
        else if (s === 'learning') learning++;
        else if (s === 'review') review++;
      }
      const unseen = items.length - mastered - learning - review;
      const pct = items.length > 0 ? Math.round((mastered / items.length) * 100) : 0;
      return {
        program: p,
        name: formatProgramLabel(p),
        fullName: formatProgramLabel(p),
        習得済: mastered,
        学習中: learning,
        要復習: review,
        未学習: unseen,
        total: items.length,
        pct,
      };
    });
  }, [gradeFilter, gradeItems, stats]);

  const dailyData = useMemo(() => getLast7DaysData(stats), [stats]);

  const modeChartData = useMemo(() => {
    return (Object.keys(MODE_LABELS) as StudyMode[]).map((mode) => {
      const m = stats.modes[mode];
      const accuracy = m.attempts > 0 ? Math.round((m.correct / m.attempts) * 100) : 0;
      return {
        mode,
        name: MODE_LABELS[mode],
        正答率: accuracy,
        回答数: m.attempts,
      };
    });
  }, [stats]);

  const missedWords = useMemo(() => buildMissedWordRows(stats, gradeFilter), [stats, gradeFilter]);
  const studiedWords = useMemo(() => buildStudiedWordRows(stats, gradeFilter), [stats, gradeFilter]);
  const activeWordRows = useMemo(() => {
    const base = wordTab === 'missed' ? missedWords : studiedWords;
    const q = wordSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.term.toLowerCase().includes(q) ||
        r.meaning.toLowerCase().includes(q) ||
        r.programLabel.toLowerCase().includes(q) ||
        r.unit.toLowerCase().includes(q)
    );
  }, [missedWords, studiedWords, wordSearch, wordTab]);
  const visibleWordRows = showAllWords ? activeWordRows : activeWordRows.slice(0, 40);

  return (
    <div className="space-y-6 animate-pop-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            学習の進捗グラフ
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            PROGRAMごとの習熟状況、日別のがんばり、モード別の正答率をひと目で確認できます。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setGradeFilter('ALL')}
              className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                gradeFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              全学年
            </button>
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  gradeFilter === g ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {g}年
              </button>
            ))}
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-700 hover:border-rose-200 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              リセット
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
              >
                本当に消去
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 cursor-pointer whitespace-nowrap"
              >
                やめる
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            習得済み単語
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {summary.mastered}
            <span className="text-sm font-normal text-slate-400"> / {summary.total}</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all"
              style={{ width: `${Math.round((summary.mastered / summary.total) * 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Target className="h-4 w-4 text-sky-600" />
            通算正答率
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {summary.accuracy}%
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {stats.totalCorrect} 正解 / {stats.totalAnswered} 回答
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Flame className="h-4 w-4 text-amber-500" />
            連続学習
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {stats.streakDays}
            <span className="text-sm font-normal text-slate-400"> 日</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            最大コンボ {stats.bestCombo} 連続
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Award className="h-4 w-4 text-sky-600" />
            Lv.{rank.level} {rank.title}
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {stats.xp}
            <span className="text-sm font-normal text-slate-400"> XP</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-sky-600 transition-all" style={{ width: `${rankPct}%` }} />
          </div>
        </div>
      </div>

      {/* Main Stacked Chart: Program Mastery */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            PROGRAM・READING別 習熟度
          </h2>
          <span className="text-xs text-slate-500">
            要復習 {summary.review}語 · 学習中 {summary.learning}語 · 未学習 {summary.unseen}語
          </span>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={programChartData} margin={{ top: 8, right: 8, left: -16, bottom: 28 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="name"
                interval={0}
                angle={-32}
                textAnchor="end"
                height={62}
                tick={{ fontSize: 10, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 4px 12px rgba(15,23,42,0.06)',
                  fontSize: 12,
                }}
                labelFormatter={(label) => {
                  const row = programChartData.find((d) => d.name === label);
                  return row ? `${row.fullName}（全${row.total}語）` : String(label);
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Bar dataKey="習得済" stackId="a" fill="#059669" radius={[0, 0, 0, 0]} />
              <Bar dataKey="学習中" stackId="a" fill="#0284C7" />
              <Bar dataKey="要復習" stackId="a" fill="#E11D48" />
              <Bar dataKey="未学習" stackId="a" fill="#E2E8F0" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Secondary Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
            直近7日間の学習量と正答率
          </h2>
          <p className="text-xs text-slate-500 mb-4">毎日のペースをつかもう</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dailyData} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                <Bar yAxisId="left" dataKey="answered" name="回答数" fill="#0284C7" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="accuracy"
                  name="正答率(%)"
                  stroke="#D97706"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#D97706' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mode Accuracy */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1">
            学習モード別の正答率
          </h2>
          <p className="text-xs text-slate-500 mb-4">得意・苦手なアウトプット形式をチェック</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modeChartData} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: unknown, _name: unknown, item: { payload?: { 回答数?: number } }) => [
                    `${String(value)}%（${item.payload?.回答数 ?? 0}問挑戦）`,
                    '正答率',
                  ]}
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Bar dataKey="正答率" fill="#059669" radius={[0, 6, 6, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Program quick-jump list */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-sky-600" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            単元ごとの達成率（タップで学習へ）
          </h2>
        </div>

        {/* PROGRAM list */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-sky-700">
            <BookOpen className="h-3.5 w-3.5 text-sky-600" />
            PROGRAM
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {programChartData
              .filter((p) => !isReadingProgram(p.program) && !isFurtherReadingProgram(p.program))
              .map((p) => (
                <button
                  key={p.program}
                  type="button"
                  onClick={() => onJumpToProgram(p.program, gradeFilter)}
                  className="group flex flex-col gap-2 rounded-xl border border-sky-100 bg-sky-50/30 p-4 text-left hover:border-sky-300 hover:bg-sky-50/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-display font-semibold text-slate-900">{p.fullName}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-sky-700 tabular-nums">
                      {p.pct}%
                      <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-sky-500 transition-all" style={{ width: `${p.pct}%` }} />
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    習得 {p.習得済} / {p.total}語 · 要復習 {p.要復習}語
                  </div>
                </button>
              ))}
          </div>
        </div>

        {/* READING list */}
        {programChartData.some((p) => isReadingProgram(p.program)) && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-violet-700">
              <BookMarked className="h-3.5 w-3.5 text-violet-600" />
              READING
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {programChartData
                .filter((p) => isReadingProgram(p.program))
                .map((p) => (
                  <button
                    key={p.program}
                    type="button"
                    onClick={() => onJumpToProgram(p.program, gradeFilter)}
                    className="group flex flex-col gap-2 rounded-xl border border-violet-100 bg-violet-50/30 p-4 text-left hover:border-violet-300 hover:bg-violet-50/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-display font-semibold text-slate-900">{p.fullName}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-violet-700 tabular-nums">
                        {p.pct}%
                        <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full bg-violet-500 transition-all" style={{ width: `${p.pct}%` }} />
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      習得 {p.習得済} / {p.total}語 · 要復習 {p.要復習}語
                    </div>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* FURTHER READING list */}
        {programChartData.some((p) => isFurtherReadingProgram(p.program)) && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-teal-700">
              <BookText className="h-3.5 w-3.5 text-teal-600" />
              FURTHER READING
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {programChartData
                .filter((p) => isFurtherReadingProgram(p.program))
                .map((p) => (
                  <button
                    key={p.program}
                    type="button"
                    onClick={() => onJumpToProgram(p.program, gradeFilter)}
                    className="group flex flex-col gap-2 rounded-xl border border-teal-100 bg-teal-50/30 p-4 text-left hover:border-teal-300 hover:bg-teal-50/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-display font-semibold text-slate-900">{p.fullName}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-teal-700 tabular-nums">
                        {p.pct}%
                        <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full bg-teal-500 transition-all" style={{ width: `${p.pct}%` }} />
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      習得 {p.習得済} / {p.total}語 · 要復習 {p.要復習}語
                    </div>
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Missed & Studied Words Review Center */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-500" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              学習した単語・間違えた単語の復習
            </h2>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setWordTab('missed');
                setShowAllWords(false);
              }}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                wordTab === 'missed' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              間違えた単語 ({missedWords.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setWordTab('studied');
                setShowAllWords(false);
              }}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                wordTab === 'studied' ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              学習した単語 ({studiedWords.length})
            </button>
          </div>
        </div>

        {/* One-tap Weak Word Drill Launchers + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[190px] max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={wordSearch}
              onChange={(e) => setWordSearch(e.target.value)}
              placeholder="単語・意味・単元で検索..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs font-medium text-slate-800 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/15"
            />
          </div>

          {missedWords.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onReviewWords(
                    missedWords.map((r) => r.wordId),
                    'choice'
                  )
                }
                className="game-btn-press inline-flex items-center gap-1.5 rounded-xl border-b-4 border-rose-700 bg-rose-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-rose-400 active:border-b-2 cursor-pointer whitespace-nowrap"
              >
                <ListChecks className="h-3.5 w-3.5" />
                4択で復習
              </button>
              <button
                type="button"
                onClick={() =>
                  onReviewWords(
                    missedWords.map((r) => r.wordId),
                    'dictation'
                  )
                }
                className="game-btn-press inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-sky-300 hover:bg-sky-50/50 cursor-pointer whitespace-nowrap"
              >
                <Headphones className="h-3.5 w-3.5 text-sky-600" />
                リスニング復習
              </button>
              <button
                type="button"
                onClick={() =>
                  onReviewWords(
                    missedWords.map((r) => r.wordId),
                    'spelling'
                  )
                }
                className="game-btn-press inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 cursor-pointer whitespace-nowrap"
              >
                <Keyboard className="h-3.5 w-3.5 text-emerald-600" />
                スペル記述復習
              </button>
            </div>
          )}
        </div>

        {activeWordRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-7 text-center text-sm text-slate-500">
            {wordSearch.trim()
              ? '検索条件に合う単語が見つかりませんでした。'
              : wordTab === 'missed'
                ? 'まだ間違えた単語はありません。クイズに挑戦すると間違い回数や正答率がここに表示されます。'
                : 'まだ学習した単語はありません。クイズや単語帳を使うとここに記録されます。'}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-2 py-2.5 w-10 text-center">音</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">英単語・表現</th>
                  <th className="px-3 py-2.5 min-w-[140px]">意味</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">単元</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">間違い</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">正解</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">回答数</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">正答率</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">最終学習</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleWordRows.map((r) => (
                  <tr key={r.wordId} className="hover:bg-slate-50/70">
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => speakEnglish(r.spoken)}
                        aria-label={`${r.term}の発音をきく`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-sky-600 hover:border-sky-300 hover:bg-sky-50 cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                    <td className="px-3 py-2 font-display font-bold text-slate-900 whitespace-nowrap">
                      {r.term}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{r.meaning}</td>
                    <td className="px-3 py-2 text-xs text-slate-500 whitespace-nowrap">
                      {r.grade}年 · {r.programLabel} · {r.unit}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-rose-600 tabular-nums">
                      {r.wrong}回
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-emerald-600 tabular-nums">
                      {r.correct}回
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-600 tabular-nums">
                      {r.attempts}回
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-slate-800 tabular-nums">
                      {r.accuracy}%
                    </td>
                    <td className="px-3 py-2 text-[11px] text-slate-400 whitespace-nowrap tabular-nums">
                      {r.lastPracticedLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {activeWordRows.length > 40 && (
              <div className="bg-slate-50 border-t border-slate-100 px-3 py-2.5 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllWords((v) => !v)}
                  className="text-xs font-bold text-sky-700 hover:text-sky-800 cursor-pointer"
                >
                  {showAllWords
                    ? '先頭40語のみ表示に戻す'
                    : `すべて表示する（残り ${activeWordRows.length - 40} 語）`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Badges */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-slate-900">バッジコレクション</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            獲得 {stats.badges.length} / {BADGE_DEFS.length}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BADGE_DEFS.map((b) => {
            const unlocked = stats.badges.includes(b.id);
            return (
              <div
                key={b.id}
                className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                  unlocked ? 'border-amber-200 bg-amber-50/40' : 'border-slate-100 bg-slate-50/60 opacity-55'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    unlocked ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-400'
                  }`}
                >
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {b.title}
                    {unlocked && <span className="ml-1.5 text-[11px] font-medium text-emerald-700">獲得済</span>}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{b.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
