// Generated vocabulary helper (1年: 684語, 2年: 660語, 3年: 543語, 合計: 1,887語)
import rawVocab from "./vocabRaw.json";

export type GradeLevel = 1 | 2 | 3;

export interface VocabItem {
  id: string;
  grade: GradeLevel;
  program: string;
  unit: string;
  term: string;
  baseWord: string;
  pos: string;
  meaning: string;
  fullMeaning: string;
  important: boolean;
  spoken: string;
  accepted: string[];
}

export const VOCAB_ITEMS: VocabItem[] = rawVocab as VocabItem[];

export const GRADES: GradeLevel[] = [1, 2, 3];

function programRank(program: string): [number, number] {
  const m = program.match(/^(PROGRAM|READING|FURTHER READING)\s*(\d+)$/);
  if (!m) return [3, 0];
  const groupOrder = m[1] === "PROGRAM" ? 0 : m[1] === "READING" ? 1 : 2;
  return [groupOrder, Number(m[2])];
}

export function sortPrograms(programs: string[]): string[] {
  return [...programs].sort((a, b) => {
    const [ga, na] = programRank(a);
    const [gb, nb] = programRank(b);
    if (ga !== gb) return ga - gb;
    if (na !== nb) return na - nb;
    return a.localeCompare(b, "ja");
  });
}

export const PROGRAMS: string[] = sortPrograms(Array.from(new Set(VOCAB_ITEMS.map((v) => v.program))));

export function getProgramsForGrade(grade: GradeLevel | "ALL"): string[] {
  const source = grade === "ALL" ? VOCAB_ITEMS : VOCAB_ITEMS.filter((v) => v.grade === grade);
  return sortPrograms(Array.from(new Set(source.map((v) => v.program))));
}

export function getUnitsForScope(grade: GradeLevel | "ALL", program: string): string[] {
  const source = VOCAB_ITEMS.filter((v) => {
    if (grade !== "ALL" && v.grade !== grade) return false;
    if (program !== "ALL" && v.program !== program) return false;
    return true;
  });
  return Array.from(new Set(source.map((v) => v.unit)));
}

export function isReadingProgram(program: string): boolean {
  return program.startsWith("READING");
}

export function isFurtherReadingProgram(program: string): boolean {
  return program.startsWith("FURTHER READING");
}

export function getProgramGroupsForGrade(grade: GradeLevel | "ALL"): {
  programs: string[];
  readings: string[];
  furtherReadings: string[];
  others: string[];
} {
  const all = getProgramsForGrade(grade);
  const programs: string[] = [];
  const readings: string[] = [];
  const furtherReadings: string[] = [];
  const others: string[] = [];
  for (const p of all) {
    if (p.startsWith("PROGRAM")) programs.push(p);
    else if (p.startsWith("READING")) readings.push(p);
    else if (p.startsWith("FURTHER READING")) furtherReadings.push(p);
    else others.push(p);
  }
  return { programs, readings, furtherReadings, others };
}

export function getCountForScope(
  grade: GradeLevel | "ALL",
  program = "ALL",
  unit = "ALL"
): number {
  let count = 0;
  for (const v of VOCAB_ITEMS) {
    if (grade !== "ALL" && v.grade !== grade) continue;
    if (program !== "ALL" && v.program !== program) continue;
    if (unit !== "ALL" && v.unit !== unit) continue;
    count++;
  }
  return count;
}

export const UNITS_BY_PROGRAM: Record<string, string[]> = PROGRAMS.reduce((acc, p) => {
  acc[p] = Array.from(new Set(VOCAB_ITEMS.filter((v) => v.program === p).map((v) => v.unit)));
  return acc;
}, {} as Record<string, string[]>);
