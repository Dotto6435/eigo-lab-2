import React from 'react';
import {
  GRADES,
  GradeLevel,
  getCountForScope,
  getProgramGroupsForGrade,
  getUnitsForScope,
  isFurtherReadingProgram,
  isReadingProgram,
} from '../data/vocabData';
import { ScopeFilter } from '../types';
import { formatProgramLabel } from '../utils/quizHelper';
import { BookMarked, BookOpen, BookText, Layers, Star } from 'lucide-react';

interface ScopeSelectorProps {
  scope: ScopeFilter;
  onChange: (next: ScopeFilter) => void;
  matchCount: number;
  compact?: boolean;
}

export const ScopeSelector: React.FC<ScopeSelectorProps> = ({
  scope,
  onChange,
  matchCount,
  compact = false,
}) => {
  const { programs, readings, furtherReadings, others } = getProgramGroupsForGrade(scope.grade);
  const units = scope.program === 'ALL' ? [] : getUnitsForScope(scope.grade, scope.program);

  const selectGrade = (grade: GradeLevel | 'ALL') => {
    onChange({ ...scope, grade, program: 'ALL', unit: 'ALL' });
  };

  const selectProgram = (program: string) => {
    onChange({ ...scope, program, unit: 'ALL' });
  };

  const selectUnit = (unit: string) => {
    onChange({ ...scope, unit });
  };

  const selectedLabelParts: string[] = [
    scope.grade === 'ALL' ? '全学年' : `${scope.grade}年`,
    scope.program === 'ALL' ? '全PROGRAM・READING' : formatProgramLabel(scope.program),
  ];
  if (scope.program !== 'ALL' && scope.unit !== 'ALL') {
    selectedLabelParts.push(scope.unit);
  }

  const isReading = isReadingProgram(scope.program);
  const isFurther = isFurtherReadingProgram(scope.program);

  return (
    <div
      className={`game-card rounded-2xl border-slate-200 bg-white space-y-3.5 ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      {/* Row 1: Grade + Status + Important */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-extrabold text-slate-500">学年</span>
          <div className="inline-flex h-10 items-center rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => selectGrade('ALL')}
              className={`h-full px-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                scope.grade === 'ALL'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              全学年
            </button>
            {GRADES.map((g: GradeLevel) => {
              const count = getCountForScope(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => selectGrade(g)}
                  className={`h-full px-2.5 sm:px-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    scope.grade === g
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g}年
                  <span
                    className={`ml-1 text-[10px] font-semibold ${
                      scope.grade === g ? 'text-sky-100' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5">
            <label htmlFor="scope-status" className="text-xs font-bold text-slate-500 whitespace-nowrap">
              状態
            </label>
            <select
              id="scope-status"
              value={scope.focusStatus}
              onChange={(e) =>
                onChange({ ...scope, focusStatus: e.target.value as ScopeFilter['focusStatus'] })
              }
              className="h-9 rounded-xl border-2 border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="all">すべて</option>
              <option value="unseen">未学習のみ</option>
              <option value="weak">要復習・学習中</option>
              <option value="mastered">習得済み</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => onChange({ ...scope, importantOnly: !scope.importantOnly })}
            className={`game-btn-press h-9 inline-flex items-center gap-1 rounded-xl border-2 px-3 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              scope.importantOnly
                ? 'border-amber-400 bg-amber-100 text-amber-900'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                scope.importantOnly ? 'fill-amber-500 text-amber-500' : 'text-slate-400'
              }`}
            />
            <span>重要のみ</span>
          </button>
        </div>
      </div>

      {/* Row 2: Separated PROGRAM / READING / FURTHER READING button groups */}
      <div className="space-y-2.5 border-t border-slate-100 pt-3">
        {/* PROGRAM group */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-2">
          <div className="inline-flex items-center gap-1.5 sm:w-36 shrink-0 sm:pt-1.5">
            <BookOpen className="h-3.5 w-3.5 text-sky-600" />
            <span className="text-xs font-extrabold tracking-wide text-sky-700">PROGRAM</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => selectProgram('ALL')}
              className={`game-btn-press h-8 px-2.5 rounded-lg border-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                scope.program === 'ALL'
                  ? 'border-slate-800 bg-slate-800 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              すべて
            </button>
            {programs.map((p) => {
              const active = scope.program === p;
              const count = getCountForScope(scope.grade, p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => selectProgram(p)}
                  className={`game-btn-press h-8 px-2.5 rounded-lg border-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    active
                      ? 'border-sky-600 bg-sky-500 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50'
                  }`}
                >
                  {formatProgramLabel(p)}
                  <span
                    className={`ml-1 text-[10px] font-semibold ${
                      active ? 'text-sky-100' : 'text-slate-400'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* READING group */}
        {readings.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-start gap-2">
            <div className="inline-flex items-center gap-1.5 sm:w-36 shrink-0 sm:pt-1.5">
              <BookMarked className="h-3.5 w-3.5 text-violet-600" />
              <span className="text-xs font-extrabold tracking-wide text-violet-700">READING</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {readings.map((r) => {
                const active = scope.program === r;
                const count = getCountForScope(scope.grade, r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => selectProgram(r)}
                    className={`game-btn-press h-8 px-2.5 rounded-lg border-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      active
                        ? 'border-violet-600 bg-violet-500 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50'
                    }`}
                  >
                    {formatProgramLabel(r)}
                    <span
                      className={`ml-1 text-[10px] font-semibold ${
                        active ? 'text-violet-100' : 'text-slate-400'
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* FURTHER READING group */}
        {furtherReadings.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-start gap-2">
            <div className="inline-flex items-center gap-1.5 sm:w-36 shrink-0 sm:pt-1.5">
              <BookText className="h-3.5 w-3.5 text-teal-600" />
              <span className="text-[11px] font-extrabold tracking-wide text-teal-700 whitespace-nowrap">
                FURTHER READING
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {furtherReadings.map((fr) => {
                const active = scope.program === fr;
                const count = getCountForScope(scope.grade, fr);
                return (
                  <button
                    key={fr}
                    type="button"
                    onClick={() => selectProgram(fr)}
                    className={`game-btn-press h-8 px-2.5 rounded-lg border-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      active
                        ? 'border-teal-600 bg-teal-500 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50'
                    }`}
                  >
                    {formatProgramLabel(fr)}
                    <span
                      className={`ml-1 text-[10px] font-semibold ${
                        active ? 'text-teal-100' : 'text-slate-400'
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Other categories if any */}
        {others.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-start gap-2">
            <div className="inline-flex items-center gap-1.5 sm:w-36 shrink-0 sm:pt-1.5">
              <Layers className="h-3.5 w-3.5 text-slate-500" />
              <span className="text-xs font-extrabold tracking-wide text-slate-600">その他</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {others.map((o) => {
                const active = scope.program === o;
                const count = getCountForScope(scope.grade, o);
                return (
                  <button
                    key={o}
                    type="button"
                    onClick={() => selectProgram(o)}
                    className={`game-btn-press h-8 px-3 rounded-lg border-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      active
                        ? 'border-slate-700 bg-slate-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {o}
                    <span
                      className={`ml-1 text-[10px] font-semibold ${
                        active ? 'text-slate-200' : 'text-slate-400'
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Unit / Section chips when a specific PROGRAM / READING / FURTHER READING is selected */}
        {scope.program !== 'ALL' && units.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-start gap-2 rounded-xl bg-slate-50/90 border border-slate-200/80 p-2.5">
            <div className="inline-flex items-center gap-1.5 sm:w-[132px] shrink-0 sm:pt-1">
              <Layers
                className={`h-3.5 w-3.5 ${
                  isFurther ? 'text-teal-600' : isReading ? 'text-violet-600' : 'text-sky-600'
                }`}
              />
              <span className="text-xs font-extrabold text-slate-600">単元</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => selectUnit('ALL')}
                className={`game-btn-press h-7 px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  scope.unit === 'ALL'
                    ? isFurther
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : isReading
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                全単元
              </button>
              {units.map((u) => {
                const active = scope.unit === u;
                const count = getCountForScope(scope.grade, scope.program, u);
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => selectUnit(u)}
                    className={`game-btn-press h-7 px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      active
                        ? isFurther
                          ? 'border-teal-600 bg-teal-500 text-white'
                          : isReading
                            ? 'border-violet-600 bg-violet-500 text-white'
                            : 'border-sky-600 bg-sky-500 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/60'
                    }`}
                  >
                    {u}
                    <span
                      className={`ml-1 text-[10px] font-semibold ${
                        active
                          ? isFurther
                            ? 'text-teal-100'
                            : isReading
                              ? 'text-violet-100'
                              : 'text-sky-100'
                          : 'text-slate-400'
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer summary line */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
        <div className="font-medium text-slate-500">
          選択中：
          <span className="font-bold text-slate-800">{selectedLabelParts.join(' · ')}</span>
          {scope.grade === 1 && (
            <span className="ml-2 text-slate-400">（1年: PROGRAM 1〜10）</span>
          )}
          {scope.grade === 2 && (
            <span className="ml-2 text-slate-400">（2年: PROGRAM 1〜8 / READING 1〜3）</span>
          )}
          {scope.grade === 3 && (
            <span className="ml-2 text-slate-400">
              （3年: PROGRAM 1〜7 / READING 1〜2 / FURTHER READING 1〜3）
            </span>
          )}
        </div>
        <div className="text-sm font-medium text-slate-600 tabular-nums">
          該当 <span className="font-mono text-base font-extrabold text-sky-600">{matchCount}</span> 語
        </div>
      </div>
    </div>
  );
};
