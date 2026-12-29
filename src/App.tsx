import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookMarked,
  BookOpen,
  BookText,
  CircleCheck,
  Flame,
  Headphones,
  Keyboard,
  LayoutGrid,
  ListChecks,
  PenLine,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Timer,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  GRADES,
  GradeLevel,
  VOCAB_ITEMS,
  VocabItem,
  getProgramGroupsForGrade,
  getUnitsForScope,
} from './data/vocabData';
import {
  AppView,
  QuizDirection,
  ScopeFilter,
  SessionResult,
  StudyMode,
  UserStats,
} from './types';
import {
  getRankInfo,
  loadStats,
  rateFlashcard,
  recordSessionComplete,
  recordWordAnswer,
  resetAllStats,
} from './utils/storage';
import { filterVocab, formatProgramLabel, pickUnambiguousSet, shuffle } from './utils/quizHelper';
import {
  AudioSettings,
  getAudioSettings,
  playFinishSound,
  stopSpeaking,
  subscribeAudioSettings,
} from './utils/audio';
import { AudioSettingsPanel } from './components/AudioSettingsPanel';
import { TopNav } from './components/TopNav';
import { ScopeSelector } from './components/ScopeSelector';
import { SessionSummary } from './components/SessionSummary';
import { FlashcardsView } from './components/FlashcardsView';
import { ProgressView } from './components/ProgressView';
import { ChoiceQuiz } from './components/modes/ChoiceQuiz';
import { DictationQuiz } from './components/modes/DictationQuiz';
import { SpellingQuiz } from './components/modes/SpellingQuiz';
import { ScrambleQuiz } from './components/modes/ScrambleQuiz';
import { PairMatchGame } from './components/modes/PairMatchGame';
import { SprintQuiz } from './components/modes/SprintQuiz';
import { TrueFalseQuiz } from './components/modes/TrueFalseQuiz';

interface ModeMeta {
  id: StudyMode;
  title: string;
  subtitle: string;
  tag: string;
  accent: string;
  cardBorder: string;
  ctaColor: string;
  icon: React.FC<{ className?: string }>;
}

const MODES: ModeMeta[] = [
  {
    id: 'choice',
    title: '4択クイズ',
    subtitle: '英→日・日→英を切り替えてテンポよく確認。キー操作 1〜4 にも対応。',
    tag: '定番',
    accent: 'text-white bg-sky-500 border-b-2 border-sky-700',
    cardBorder: 'border-sky-200 hover:border-sky-400',
    ctaColor: 'text-sky-600',
    icon: ListChecks,
  },
  {
    id: 'dictation',
    title: 'リスニング書き取り',
    subtitle: '発音を聞いて英語を入力。ゆっくり再生や文字ごとの赤チェック付き。',
    tag: '耳＋スペル',
    accent: 'text-white bg-indigo-500 border-b-2 border-indigo-700',
    cardBorder: 'border-indigo-200 hover:border-indigo-400',
    ctaColor: 'text-indigo-600',
    icon: Headphones,
  },
  {
    id: 'spelling',
    title: '日本語→英語記述',
    subtitle: '日本語の意味を見て英語のスペルを入力。文字数・発音ヒントと赤チェック付き。',
    tag: '書く力',
    accent: 'text-white bg-emerald-500 border-b-2 border-emerald-700',
    cardBorder: 'border-emerald-200 hover:border-emerald-400',
    ctaColor: 'text-emerald-600',
    icon: PenLine,
  },
  {
    id: 'scramble',
    title: '並べ替え＆記述',
    subtitle: 'ブロック並べ替えと自由記述をいつでも切替。長めの熟語も楽しく習得。',
    tag: 'スペル練習',
    accent: 'text-white bg-amber-500 border-b-2 border-amber-700',
    cardBorder: 'border-amber-200 hover:border-amber-400',
    ctaColor: 'text-amber-600',
    icon: Keyboard,
  },
  {
    id: 'match',
    title: 'スピード・ペアマッチ',
    subtitle: '英語カード（音つき）と日本語カードを素早くペアにしてタイムを競う。',
    tag: 'ゲーム',
    accent: 'text-white bg-rose-500 border-b-2 border-rose-700',
    cardBorder: 'border-rose-200 hover:border-rose-400',
    ctaColor: 'text-rose-600',
    icon: LayoutGrid,
  },
  {
    id: 'sprint',
    title: '30秒タイムアタック',
    subtitle: '制限時間内に何問正解できるか挑戦。5連続正解で+2秒ボーナス！',
    tag: 'スピード',
    accent: 'text-white bg-cyan-500 border-b-2 border-cyan-700',
    cardBorder: 'border-cyan-200 hover:border-cyan-400',
    ctaColor: 'text-cyan-600',
    icon: Timer,
  },
  {
    id: 'truefalse',
    title: '瞬発◯×クイズ',
    subtitle: '出た意味があっているか6秒以内に判定。矢印キーでサクサク遊べる。',
    tag: '反射神経',
    accent: 'text-white bg-violet-500 border-b-2 border-violet-700',
    cardBorder: 'border-violet-200 hover:border-violet-400',
    ctaColor: 'text-violet-600',
    icon: CircleCheck,
  },
];

const QUESTION_COUNTS = [10, 20, 30, 50, 100, 0];
const DAILY_GOAL_OPTIONS = [10, 20, 30, 50];
const DAILY_GOAL_KEY = 'eigo_lab_daily_goal_v1';

function loadDailyGoal(): number {
  try {
    const raw = Number(localStorage.getItem(DAILY_GOAL_KEY));
    if (DAILY_GOAL_OPTIONS.includes(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 20;
}

function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const FEATURED_PREVIEW_WORD =
  VOCAB_ITEMS.find((v) => v.grade === 2 && v.term === 'spaceship') ||
  VOCAB_ITEMS.find((v) => v.grade === 2 && v.term === 'penguin') ||
  VOCAB_ITEMS[0];

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [stats, setStats] = useState<UserStats>(() => loadStats());
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => getAudioSettings());
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);

  useEffect(() => {
    return subscribeAudioSettings(setAudioSettings);
  }, []);

  const [scope, setScope] = useState<ScopeFilter>({
    grade: 2,
    program: 'ALL',
    unit: 'ALL',
    importantOnly: false,
    focusStatus: 'all',
  });
  const [direction, setDirection] = useState<QuizDirection>('en-to-ja');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [dailyGoal, setDailyGoal] = useState<number>(() => loadDailyGoal());

  const handleDailyGoalChange = (nextGoal: number) => {
    setDailyGoal(nextGoal);
    try {
      localStorage.setItem(DAILY_GOAL_KEY, String(nextGoal));
    } catch {
      // ignore storage errors
    }
  };

  // Active quiz session state
  const [activeMode, setActiveMode] = useState<StudyMode | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<VocabItem[]>([]);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);
  const [sessionKey, setSessionKey] = useState(0);

  // Snapshot pool at session start so answer updates never destabilize choices
  const [sessionPool, setSessionPool] = useState<VocabItem[]>(VOCAB_ITEMS);

  const filteredWords = useMemo(() => filterVocab(scope, stats), [scope, stats]);
  const rank = getRankInfo(stats.xp);
  const xpSpan = Math.max(1, rank.nextXp - rank.currentBase);
  const xpPct = Math.min(100, Math.max(0, Math.round(((stats.xp - rank.currentBase) / xpSpan) * 100)));
  const homeProgramGroups = useMemo(() => getProgramGroupsForGrade(scope.grade), [scope.grade]);

  const gradeSummary = useMemo(() => {
    const scopeItems =
      scope.grade === 'ALL'
        ? VOCAB_ITEMS
        : VOCAB_ITEMS.filter((v) => v.grade === scope.grade);
    const total = scopeItems.length;
    const mastered = scopeItems.filter((v) => stats.words[v.id]?.status === 'mastered').length;
    const reviewItems = scopeItems.filter((v) => {
      const wp = stats.words[v.id];
      return wp && (wp.status === 'review' || wp.attempts > wp.correct);
    });
    const accuracy =
      stats.totalAnswered > 0 ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100) : 0;
    return { total, mastered, accuracy, reviewItems };
  }, [scope.grade, stats]);

  const todayKey = getTodayDateKey();
  const todayAnswered = stats.daily[todayKey]?.answered ?? 0;
  const dailyGoalPct = Math.min(100, Math.round((todayAnswered / Math.max(1, dailyGoal)) * 100));
  const dailyGoalDone = todayAnswered >= dailyGoal;

  // Audio settings are managed via AudioSettingsPanel modal

  const navigate = (nextView: AppView) => {
    stopSpeaking();
    setActiveMode(null);
    setSessionResult(null);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pickQuestions = useCallback(
    (mode: StudyMode, sourcePool: VocabItem[], limit: number): VocabItem[] => {
      const targetLimit =
        mode === 'match'
          ? Math.min(6, sourcePool.length)
          : mode === 'sprint'
            ? Math.max(40, sourcePool.length)
            : limit;
      if (sourcePool.length === 0) return [];

      const review = shuffle(sourcePool.filter((v) => stats.words[v.id]?.status === 'review'));
      const unseen = shuffle(sourcePool.filter((v) => !stats.words[v.id]));
      const learning = shuffle(sourcePool.filter((v) => stats.words[v.id]?.status === 'learning'));
      const mastered = shuffle(sourcePool.filter((v) => stats.words[v.id]?.status === 'mastered'));
      const prioritized = [...review, ...unseen, ...learning, ...mastered];

      if (mode === 'match') {
        const gradePool = VOCAB_ITEMS.filter(
          (v) => scope.grade === 'ALL' || v.grade === scope.grade
        );
        return pickUnambiguousSet(prioritized, targetLimit, gradePool);
      }
      return prioritized.slice(0, targetLimit);
    },
    [scope.grade, scope.program, stats.words]
  );

  const startSession = useCallback(
    (mode: StudyMode, customList?: VocabItem[], customScope?: ScopeFilter) => {
      stopSpeaking();
      const targetScope = customScope ?? scope;
      const pool = customList ?? filterVocab(targetScope, stats);
      const count = questionCount === 0 ? pool.length : questionCount;
      const chosen = customList ? shuffle(customList) : pickQuestions(mode, pool, count);

      const fallbackPool = pool.length >= 4 ? pool : VOCAB_ITEMS;
      setSessionPool(fallbackPool);

      if (chosen.length === 0) {
        const fallback = pickQuestions(mode, VOCAB_ITEMS, Math.min(10, count || 10));
        setSessionQuestions(fallback);
      } else {
        setSessionQuestions(chosen);
      }

      setSessionResult(null);
      setSessionKey((k) => k + 1);
      setActiveMode(mode);
      setView('practice');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pickQuestions, questionCount, scope, stats]
  );

  const handleQuickStart = () => {
    startSession(
      'choice',
      undefined,
      filteredWords.length >= 4 ? scope : { ...scope, program: 'ALL', unit: 'ALL', focusStatus: 'all' }
    );
  };

  const handleWordAnswer = useCallback(
    (wordId: string, isCorrect: boolean, combo: number) => {
      if (!activeMode) return;
      setStats((prev) => recordWordAnswer(prev, wordId, activeMode, isCorrect, combo));
    },
    [activeMode]
  );

  const handleSessionFinish = useCallback((result: SessionResult) => {
    playFinishSound();
    setStats((prev) =>
      recordSessionComplete(prev, result.mode, result.mode === 'sprint' ? result.correct : undefined)
    );
    setSessionResult(result);
  }, []);

  const handleRateFlashcard = useCallback(
    (wordId: string, rating: 'mastered' | 'learning' | 'review') => {
      setStats((prev) => rateFlashcard(prev, wordId, rating));
    },
    []
  );

  const handleJumpToProgram = (program: string, gradeOverride?: GradeLevel | 'ALL') => {
    const nextGrade = gradeOverride ?? scope.grade;
    setScope({
      grade: nextGrade,
      program,
      unit: 'ALL',
      importantOnly: false,
      focusStatus: 'all',
    });
    setActiveMode(null);
    setSessionResult(null);
    setView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col game-canvas-bg text-slate-900">
      <TopNav activeView={view} onNavigate={navigate} onQuickStart={handleQuickStart} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
        {/* HOME VIEW */}
        {view === 'home' && (
          <div className="space-y-9 animate-pop-in">
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-bold text-sky-700">
                    学年別対応 · 全{VOCAB_ITEMS.length}語収録
                  </span>
                  <div className="inline-flex rounded-xl bg-white/90 border-2 border-sky-100 p-1 text-xs font-bold shadow-sm">
                    <button
                      type="button"
                      onClick={() => setScope({ ...scope, grade: 'ALL', program: 'ALL', unit: 'ALL' })}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        scope.grade === 'ALL' ? 'bg-sky-500 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      全学年
                    </button>
                    {GRADES.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setScope({ ...scope, grade: g, program: 'ALL', unit: 'ALL' })}
                        className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          scope.grade === g ? 'bg-sky-500 text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {g}年
                      </button>
                    ))}
                  </div>
                </div>

                <h1
                  className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.15]"
                  style={{ textWrap: 'balance' }}
                >
                  今日の単語トレーニング
                </h1>

                <p className="text-[13px] sm:text-base font-medium text-slate-600 whitespace-nowrap">
                  学年・単元別に、クイズやゲームで楽しく学習。
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('practice')}
                    className="game-btn-press inline-flex items-center gap-2 rounded-2xl border-b-4 border-sky-700 bg-sky-500 px-6 py-3.5 text-sm sm:text-base font-extrabold text-white hover:bg-sky-400 active:border-b-2 cursor-pointer whitespace-nowrap"
                  >
                    範囲を選んでスタート
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('flashcards')}
                    className="game-btn-press inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 border-b-4 bg-white px-5 py-3 text-sm sm:text-base font-bold text-slate-700 hover:border-sky-300 hover:bg-sky-50/50 active:border-b-2 cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4 text-sky-600" />
                    単語帳を開く
                  </button>
                </div>
              </div>

              {/* Right Interactive Spelling Quiz Preview */}
              <div className="lg:col-span-5 flex flex-col justify-between game-card rounded-3xl border-emerald-200 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <PenLine className="h-3.5 w-3.5" />
                    日本語→英語記述 プレビュー
                  </span>
                  <span>
                    {FEATURED_PREVIEW_WORD.grade}年 · {formatProgramLabel(FEATURED_PREVIEW_WORD.program)}
                  </span>
                </div>

                <div className="my-4 rounded-2xl border-2 border-emerald-100 bg-emerald-50/50 p-4 sm:p-5 space-y-4">
                  <div className="text-center space-y-1">
                    <div className="text-[11px] font-bold text-emerald-700">この意味を英語で書こう</div>
                    <div className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                      {FEATURED_PREVIEW_WORD.meaning}
                    </div>
                    {FEATURED_PREVIEW_WORD.pos && (
                      <div className="text-xs font-semibold text-slate-500">{FEATURED_PREVIEW_WORD.pos}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {FEATURED_PREVIEW_WORD.term.split('').map((ch, i) => (
                      <span
                        key={i}
                        className={`inline-flex h-9 w-7 sm:h-10 sm:w-8 items-center justify-center rounded-lg border-b-2 font-mono text-base sm:text-lg font-extrabold ${
                          i < 2
                            ? 'border-emerald-300 bg-white text-emerald-700 shadow-xs'
                            : i < 5
                              ? 'border-sky-300 bg-sky-50 text-sky-700 shadow-xs'
                              : 'border-dashed border-slate-300 bg-white/70 text-transparent'
                        }`}
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                  <div className="text-center text-[11px] font-bold text-slate-500 tabular-nums">
                    ヒント：{FEATURED_PREVIEW_WORD.term.length}文字 · 1文字ごとに赤チェック
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display text-lg font-extrabold text-slate-900">
                      {FEATURED_PREVIEW_WORD.term}
                    </div>
                    <div className="text-xs font-medium text-slate-500 truncate">{FEATURED_PREVIEW_WORD.fullMeaning}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startSession('spelling')}
                    className="game-btn-press inline-flex items-center gap-1.5 rounded-xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-400 active:border-b-2 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    あそんでみる
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* Full-width Player HUD Strip */}
            <section className="game-card rounded-3xl border-slate-200 bg-white p-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 items-center">
                <div className="col-span-2 lg:col-span-1 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1 text-sky-700">
                      <Zap className="h-4 w-4 fill-sky-500 text-sky-500" />
                      Lv.{rank.level} · {rank.title}
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">{stats.xp} XP</span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden shadow-inner">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-500"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 font-medium tabular-nums">
                    次のレベルまであと {Math.max(0, rank.nextXp - stats.xp)} XP
                  </div>
                </div>

                <div className="lg:border-l-2 lg:border-slate-100 lg:pl-5">
                  <div className="text-xs font-bold text-slate-500">
                    習得済み（{scope.grade === 'ALL' ? '全学年' : `${scope.grade}年`}）
                  </div>
                  <div className="mt-0.5 font-mono text-2xl font-extrabold text-emerald-600 tabular-nums">
                    {gradeSummary.mastered}
                    <span className="text-sm font-bold text-slate-400"> / {gradeSummary.total}</span>
                  </div>
                </div>

                <div className="lg:border-l-2 lg:border-slate-100 lg:pl-5">
                  <div className="text-xs font-bold text-slate-500">通算正答率</div>
                  <div className="mt-0.5 font-mono text-2xl font-extrabold text-sky-600 tabular-nums">
                    {gradeSummary.accuracy}%
                  </div>
                </div>

                <div className="lg:border-l-2 lg:border-slate-100 lg:pl-5">
                  <div className="text-xs font-bold text-slate-500">連続学習</div>
                  <div className="mt-0.5 inline-flex items-baseline gap-1 font-mono text-2xl font-extrabold text-amber-500 tabular-nums">
                    <Flame className="h-5 w-5 fill-amber-400 text-amber-500 self-center" />
                    {stats.streakDays}
                    <span className="text-sm font-bold text-slate-400">日</span>
                  </div>
                </div>
              </div>

              {/* Daily Goal & One-Tap Weak Word Review Bar */}
              <div className="mt-4 pt-4 border-t-2 border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex-1 min-w-[240px] space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <Target className={`h-4 w-4 ${dailyGoalDone ? 'text-emerald-600' : 'text-sky-600'}`} />
                      今日の目標：
                      <span className={`font-mono tabular-nums ${dailyGoalDone ? 'text-emerald-600' : 'text-sky-700'}`}>
                        {todayAnswered} / {dailyGoal} 問
                      </span>
                      {dailyGoalDone && (
                        <span className="ml-1 text-emerald-600 font-extrabold">達成！</span>
                      )}
                    </span>
                    <div className="inline-flex items-center gap-1">
                      {DAILY_GOAL_OPTIONS.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => handleDailyGoalChange(g)}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
                            dailyGoal === g
                              ? 'bg-sky-500 text-white'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {g}問
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden shadow-inner">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        dailyGoalDone
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          : 'bg-gradient-to-r from-amber-400 to-orange-400'
                      }`}
                      style={{ width: `${dailyGoalPct}%` }}
                    />
                  </div>
                </div>

                {gradeSummary.reviewItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startSession('choice', gradeSummary.reviewItems)}
                    className="game-btn-press inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-rose-700 bg-rose-500 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-rose-400 active:border-b-2 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    苦手単語を復習（{gradeSummary.reviewItems.length}語）
                  </button>
                )}
              </div>
            </section>

            {/* 7 Game Modes */}
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                    7つの学習ゲーム
                  </h2>
                  <p className="text-sm font-medium text-slate-600 mt-0.5">
                    気分やテスト前の目的に合わせて、好きなゲームでチャレンジしよう。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('progress')}
                  className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:text-sky-800 cursor-pointer whitespace-nowrap"
                >
                  <BarChart3 className="h-4 w-4" />
                  進捗グラフを見る
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {MODES.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => startSession(m.id)}
                      className={`game-card-interactive group flex flex-col justify-between rounded-3xl bg-white p-5 text-left cursor-pointer ${m.cardBorder}`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${m.accent}`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <span className="text-xs font-bold text-slate-400">{m.tag}</span>
                        </div>
                        <div>
                          <h3 className="font-display text-base font-extrabold text-slate-900">{m.title}</h3>
                          <p className="mt-1 text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">{m.subtitle}</p>
                        </div>
                      </div>
                      <div className={`mt-4 inline-flex items-center gap-1 text-xs font-extrabold ${m.ctaColor}`}>
                        プレイする
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => navigate('progress')}
                  className="game-card-interactive group flex flex-col justify-between rounded-3xl border-slate-700 bg-slate-900 p-5 text-left text-white cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300 border-b-2 border-sky-400/30">
                        <BarChart3 className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-bold text-slate-400">グラフ分析</span>
                    </div>
                    <div>
                      <h3 className="font-display text-base font-extrabold">進捗ダッシュボード</h3>
                      <p className="mt-1 text-xs sm:text-sm font-medium text-slate-300 leading-relaxed">
                        学年・PROGRAM別の達成度、7日間の学習量、バッジ獲得状況をグラフで確認。
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-sky-300">
                    グラフをひらく
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              </div>
            </section>

            {/* Quick Unit Stage Map */}
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                    単元ステージから選ぶ（{scope.grade === 'ALL' ? '全学年' : `${scope.grade}年`}）
                  </h2>
                  <p className="text-sm font-medium text-slate-600 mt-0.5">
                    {scope.grade === 1
                      ? '1年生は PROGRAM 1〜10（全684語）が収録されています。'
                      : scope.grade === 2
                        ? '2年生は PROGRAM 1〜8 と READING 1〜3（全660語）に分かれています。'
                        : scope.grade === 3
                          ? '3年生は PROGRAM 1〜7・READING 1〜2・FURTHER READING 1〜3（全543語）に分かれています。'
                          : '学年を選ぶと、それぞれの PROGRAM・READING・FURTHER READING 別に整理して表示されます。'}
                  </p>
                </div>

                <div className="inline-flex rounded-xl bg-white/90 border-2 border-slate-200 p-1 text-xs font-bold shadow-sm">
                  <button
                    type="button"
                    onClick={() => setScope({ ...scope, grade: 'ALL', program: 'ALL', unit: 'ALL' })}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      scope.grade === 'ALL' ? 'bg-sky-500 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    全学年
                  </button>
                  {GRADES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setScope({ ...scope, grade: g, program: 'ALL', unit: 'ALL' })}
                      className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        scope.grade === g ? 'bg-sky-500 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {g}年
                    </button>
                  ))}
                </div>
              </div>

              {homeProgramGroups.programs.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-sky-600" />
                    <h3 className="font-display text-sm font-extrabold tracking-wide text-sky-800">
                      PROGRAM
                    </h3>
                    <span className="text-xs font-bold text-slate-400 tabular-nums">
                      {homeProgramGroups.programs.length} ステージ
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {homeProgramGroups.programs.map((prog) => {
                      const progWords = VOCAB_ITEMS.filter(
                        (v) => (scope.grade === 'ALL' || v.grade === scope.grade) && v.program === prog
                      );
                      const unitCount = getUnitsForScope(scope.grade, prog).length;
                      const mastered = progWords.filter(
                        (v) => stats.words[v.id]?.status === 'mastered'
                      ).length;
                      const pct = progWords.length > 0 ? Math.round((mastered / progWords.length) * 100) : 0;
                      const cleared = progWords.length > 0 && mastered === progWords.length;
                      return (
                        <button
                          key={prog}
                          type="button"
                          onClick={() => handleJumpToProgram(prog, scope.grade)}
                          className={`game-card-interactive rounded-2xl bg-white p-4 text-left cursor-pointer ${
                            cleared ? 'border-emerald-400 bg-emerald-50/40' : 'border-sky-200/80 hover:border-sky-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-extrabold text-slate-900">
                              {formatProgramLabel(prog)}
                            </span>
                            <span
                              className={`font-mono text-xs font-extrabold tabular-nums ${
                                cleared ? 'text-emerald-600' : 'text-sky-600'
                              }`}
                            >
                              {cleared ? 'CLEAR' : `${pct}%`}
                            </span>
                          </div>
                          <div className="mt-2.5 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden shadow-inner">
                            <div
                              className={`h-full rounded-full transition-all ${
                                cleared ? 'bg-emerald-500' : 'bg-sky-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-2 text-[11px] font-medium text-slate-500 tabular-nums">
                            {unitCount}単元 · {progWords.length}語 · 習得 {mastered}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {homeProgramGroups.readings.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <BookMarked className="h-4 w-4 text-violet-600" />
                    <h3 className="font-display text-sm font-extrabold tracking-wide text-violet-800">
                      READING
                    </h3>
                    <span className="text-xs font-bold text-slate-400 tabular-nums">
                      {homeProgramGroups.readings.length} ステージ
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {homeProgramGroups.readings.map((prog) => {
                      const progWords = VOCAB_ITEMS.filter(
                        (v) => (scope.grade === 'ALL' || v.grade === scope.grade) && v.program === prog
                      );
                      const unitCount = getUnitsForScope(scope.grade, prog).length;
                      const mastered = progWords.filter(
                        (v) => stats.words[v.id]?.status === 'mastered'
                      ).length;
                      const pct = progWords.length > 0 ? Math.round((mastered / progWords.length) * 100) : 0;
                      const cleared = progWords.length > 0 && mastered === progWords.length;
                      return (
                        <button
                          key={prog}
                          type="button"
                          onClick={() => handleJumpToProgram(prog, scope.grade)}
                          className={`game-card-interactive rounded-2xl bg-white p-4 text-left cursor-pointer ${
                            cleared ? 'border-emerald-400 bg-emerald-50/40' : 'border-violet-200/80 hover:border-violet-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-extrabold text-slate-900">
                              {formatProgramLabel(prog)}
                            </span>
                            <span
                              className={`font-mono text-xs font-extrabold tabular-nums ${
                                cleared ? 'text-emerald-600' : 'text-violet-600'
                              }`}
                            >
                              {cleared ? 'CLEAR' : `${pct}%`}
                            </span>
                          </div>
                          <div className="mt-2.5 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden shadow-inner">
                            <div
                              className={`h-full rounded-full transition-all ${
                                cleared ? 'bg-emerald-500' : 'bg-violet-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-2 text-[11px] font-medium text-slate-500 tabular-nums">
                            {unitCount}セクション · {progWords.length}語 · 習得 {mastered}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {homeProgramGroups.furtherReadings.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <BookText className="h-4 w-4 text-teal-600" />
                    <h3 className="font-display text-sm font-extrabold tracking-wide text-teal-800">
                      FURTHER READING
                    </h3>
                    <span className="text-xs font-bold text-slate-400 tabular-nums">
                      {homeProgramGroups.furtherReadings.length} ステージ
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {homeProgramGroups.furtherReadings.map((prog) => {
                      const progWords = VOCAB_ITEMS.filter(
                        (v) => (scope.grade === 'ALL' || v.grade === scope.grade) && v.program === prog
                      );
                      const unitCount = getUnitsForScope(scope.grade, prog).length;
                      const mastered = progWords.filter(
                        (v) => stats.words[v.id]?.status === 'mastered'
                      ).length;
                      const pct = progWords.length > 0 ? Math.round((mastered / progWords.length) * 100) : 0;
                      const cleared = progWords.length > 0 && mastered === progWords.length;
                      return (
                        <button
                          key={prog}
                          type="button"
                          onClick={() => handleJumpToProgram(prog, scope.grade)}
                          className={`game-card-interactive rounded-2xl bg-white p-4 text-left cursor-pointer ${
                            cleared ? 'border-emerald-400 bg-emerald-50/40' : 'border-teal-200/80 hover:border-teal-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-extrabold text-slate-900">
                              {formatProgramLabel(prog)}
                            </span>
                            <span
                              className={`font-mono text-xs font-extrabold tabular-nums ${
                                cleared ? 'text-emerald-600' : 'text-teal-600'
                              }`}
                            >
                              {cleared ? 'CLEAR' : `${pct}%`}
                            </span>
                          </div>
                          <div className="mt-2.5 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden shadow-inner">
                            <div
                              className={`h-full rounded-full transition-all ${
                                cleared ? 'bg-emerald-500' : 'bg-teal-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-2 text-[11px] font-medium text-slate-500 tabular-nums">
                            {unitCount}セクション · {progWords.length}語 · 習得 {mastered}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* PRACTICE HUB / ACTIVE SESSION */}
        {view === 'practice' && (
          <>
            {sessionResult ? (
              <SessionSummary
                result={sessionResult}
                onRetryAll={() => startSession(sessionResult.mode)}
                onRetryMissed={(missedIds) => {
                  const missedItems = VOCAB_ITEMS.filter((v) => missedIds.includes(v.id));
                  startSession(sessionResult.mode, missedItems);
                }}
                onBackToModes={() => {
                  setActiveMode(null);
                  setSessionResult(null);
                }}
                onViewProgress={() => navigate('progress')}
              />
            ) : activeMode === 'choice' ? (
              <ChoiceQuiz
                key={sessionKey}
                questions={sessionQuestions}
                pool={sessionPool}
                direction={direction}
                onAnswer={handleWordAnswer}
                onFinish={handleSessionFinish}
                onExit={() => setActiveMode(null)}
              />
            ) : activeMode === 'dictation' ? (
              <DictationQuiz
                key={sessionKey}
                questions={sessionQuestions}
                onAnswer={handleWordAnswer}
                onFinish={handleSessionFinish}
                onExit={() => setActiveMode(null)}
              />
            ) : activeMode === 'spelling' ? (
              <SpellingQuiz
                key={sessionKey}
                questions={sessionQuestions}
                onAnswer={handleWordAnswer}
                onFinish={handleSessionFinish}
                onExit={() => setActiveMode(null)}
              />
            ) : activeMode === 'scramble' ? (
              <ScrambleQuiz
                key={sessionKey}
                questions={sessionQuestions}
                onAnswer={handleWordAnswer}
                onFinish={handleSessionFinish}
                onExit={() => setActiveMode(null)}
              />
            ) : activeMode === 'match' ? (
              <PairMatchGame
                key={sessionKey}
                questions={sessionQuestions}
                onAnswer={handleWordAnswer}
                onFinish={handleSessionFinish}
                onExit={() => setActiveMode(null)}
              />
            ) : activeMode === 'sprint' ? (
              <SprintQuiz
                key={sessionKey}
                questions={sessionQuestions}
                pool={sessionPool}
                bestScore={stats.sprintBest ?? 0}
                onAnswer={handleWordAnswer}
                onFinish={handleSessionFinish}
                onExit={() => setActiveMode(null)}
              />
            ) : activeMode === 'truefalse' ? (
              <TrueFalseQuiz
                key={sessionKey}
                questions={sessionQuestions}
                pool={sessionPool}
                onAnswer={handleWordAnswer}
                onFinish={handleSessionFinish}
                onExit={() => setActiveMode(null)}
              />
            ) : (
              /* Practice Configurator */
              <div className="space-y-6 animate-pop-in">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    範囲とモードをえらぼう
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    学年・PROGRAM・単元・重要マークで絞り込んで出題できます。
                  </p>
                </div>

                <ScopeSelector scope={scope} onChange={setScope} matchCount={filteredWords.length} />

                {/* Direction & Length Settings */}
                <div className="game-card flex flex-wrap items-center gap-4 sm:gap-6 rounded-2xl border-slate-200 bg-white px-4 py-3.5 text-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-slate-500">出題向き</span>
                    <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setDirection('en-to-ja')}
                        className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          direction === 'en-to-ja'
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        英語（英→日）
                      </button>
                      <button
                        type="button"
                        onClick={() => setDirection('ja-to-en')}
                        className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          direction === 'ja-to-en'
                            ? 'bg-sky-500 text-white shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        日本語（日→英）
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-bold text-slate-500">問題数</span>
                    <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-bold">
                      {QUESTION_COUNTS.map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setQuestionCount(n)}
                          className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                            questionCount === n
                              ? 'bg-sky-500 text-white shadow-sm'
                              : 'text-slate-600'
                          }`}
                        >
                          {n === 0 ? 'すべて' : `${n}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setAudioMenuOpen(true)}
                    className="game-btn-press ml-auto inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-sky-300 hover:bg-sky-50/50 hover:text-sky-800 transition-colors cursor-pointer whitespace-nowrap tabular-nums"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-sky-600" />
                    <span>
                      音声設定（{Math.round(audioSettings.volume * 100)}% · {audioSettings.rate.toFixed(2)}x）
                    </span>
                  </button>
                </div>

                {filteredWords.length === 0 && (
                  <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
                    現在の絞り込み条件に該当する単語がありません（このままスタートすると全範囲から出題します）。
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {MODES.map((m) => {
                    const Icon = m.icon;
                    const ms = stats.modes[m.id];
                    const acc = ms.attempts > 0 ? Math.round((ms.correct / ms.attempts) * 100) : null;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => startSession(m.id)}
                        className={`game-card-interactive group flex flex-col justify-between rounded-3xl bg-white p-5 text-left cursor-pointer ${m.cardBorder}`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${m.accent}`}>
                              <Icon className="h-5 w-5" />
                            </div>
                            <span className="text-xs font-bold text-slate-400 tabular-nums">
                              {m.id === 'sprint' && (stats.sprintBest ?? 0) > 0
                                ? `自己ベスト ${stats.sprintBest}`
                                : acc !== null
                                  ? `正答率 ${acc}%`
                                  : m.tag}
                            </span>
                          </div>
                          <div>
                            <h3 className="font-display text-lg font-extrabold text-slate-900">{m.title}</h3>
                            <p className="mt-1 text-sm font-medium text-slate-600 leading-relaxed">{m.subtitle}</p>
                          </div>
                        </div>
                        <div className="mt-5 inline-flex items-center gap-1.5 rounded-xl border-b-4 border-slate-950 bg-slate-800 px-4 py-2 text-xs font-extrabold text-white group-hover:bg-sky-500 group-hover:border-sky-700 transition-colors w-fit">
                          プレイする
                          <ArrowRight className="h-3.5 w-3.5" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* FLASHCARDS VIEW */}
        {view === 'flashcards' && (
          <FlashcardsView
            items={filteredWords}
            scope={scope}
            onScopeChange={setScope}
            stats={stats}
            direction={direction}
            onDirectionChange={setDirection}
            onRate={handleRateFlashcard}
          />
        )}

        {/* PROGRESS VIEW */}
        {view === 'progress' && (
          <ProgressView
            stats={stats}
            onJumpToProgram={handleJumpToProgram}
            onReviewWords={(wordIds, mode) => {
              const targetItems = VOCAB_ITEMS.filter((v) => wordIds.includes(v.id));
              if (targetItems.length > 0) startSession(mode, targetItems);
            }}
            onReset={() => setStats(resetAllStats())}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70 mt-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>Eigo Lab 2 · 全学年 {VOCAB_ITEMS.length}語（1年・2年・3年対応）</span>
          <button
            type="button"
            onClick={() => setAudioMenuOpen(true)}
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-sky-700 cursor-pointer tabular-nums"
          >
            {audioSettings.volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-sky-600" />
            )}
            <span>
              音声設定（音量 {Math.round(audioSettings.volume * 100)}% · 速度 {audioSettings.rate.toFixed(2)}x）
            </span>
          </button>
        </div>
      </footer>

      <AudioSettingsPanel open={audioMenuOpen} onClose={() => setAudioMenuOpen(false)} />
    </div>
  );
}
