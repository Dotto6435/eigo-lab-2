import { VOCAB_ITEMS, VocabItem } from '../data/vocabData';
import { ScopeFilter, UserStats } from '../types';

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function filterVocab(scope: ScopeFilter, stats?: UserStats): VocabItem[] {
  return VOCAB_ITEMS.filter((item) => {
    if (scope.grade !== 'ALL' && item.grade !== scope.grade) return false;
    if (scope.program !== 'ALL' && item.program !== scope.program) return false;
    if (scope.unit !== 'ALL' && item.unit !== scope.unit) return false;
    if (scope.importantOnly && !item.important) return false;

    if (stats && scope.focusStatus !== 'all') {
      const wp = stats.words[item.id];
      const status = wp?.status ?? 'unseen';
      if (scope.focusStatus === 'weak') {
        if (status !== 'review' && status !== 'learning') return false;
      } else if (scope.focusStatus === 'unseen') {
        if (status !== 'unseen') return false;
      } else if (scope.focusStatus === 'mastered') {
        if (status !== 'mastered') return false;
      }
    }
    return true;
  });
}

// Generic grammar/label tokens excluded from gloss-overlap checks so
// unrelated past-tense or plural words can still serve as distractors.
const GENERIC_GLOSS_TOKENS = new Set<string>([
  '過去形',
  '過去分詞',
  '過去分詞形',
  '複数形',
  '短縮形',
  '比較級',
  '最上級',
  '変化形',
  '同形',
  '現在形',
  '進行形',
  'こと',
  'もの',
  'の',
  'に',
  'を',
  'が',
  'は',
  'で',
  'へ',
  'と',
  'から',
  'まで',
  'より',
  'する',
  'いる',
  'ある',
  'ない',
  'なる',
]);

// Curated groups of interchangeable or highly confusable words/phrases
// (lower-cased base/normalized keys). Any two items belonging to the same
// group will NEVER appear together as options or pairs.
const CONFUSABLE_GROUPS: string[][] = [
  ['yourself', 'yourselves'],
  ['someone', 'anyone', 'somebody', 'anybody'],
  ['something', 'anything'],
  ['somewhere', 'anywhere'],
  ['everyone', 'everybody'],
  ['nobody', 'nothing'],
  ['want to', 'would like to'],
  ['must', 'have to'],
  ['no problem', "you're welcome"],
  ['thank', 'thanks', 'thank you', 'thanks for'],
  ['good luck', 'best wishes'],
  ['bicycle', 'bike'],
  ['airplane', 'plane'],
  ['photo', 'picture', 'shot'],
  ['shop', 'store'],
  ['college', 'university'],
  ['garbage', 'trash', 'waste'],
  ['gather', 'collect'],
  ['begin', 'start'],
  ['finish', 'end'],
  ['maybe', 'perhaps', 'probably'],
  ['but', 'however', 'though'],
  ['also', 'either', 'neither'],
  ['big', 'large', 'huge'],
  ['small', 'tiny', 'little'],
  ['a little', 'a bit', 'little', 'few', 'a few'],
  ['a lot of', 'lots of', 'many', 'much', 'a lot', 'hundreds of'],
  ['very much', 'so', 'pretty', 'quite', 'extremely'],
  ['delicious', 'tasty'],
  ['cute', 'adorable', 'lovely'],
  ['wonderful', 'amazing', 'excellent', 'awesome', 'beautiful', 'gorgeous'],
  ['happy', 'glad'],
  ['sad', 'miserable'],
  ['quiet', 'silent'],
  ['funny', 'interesting'],
  ['say', 'speak', 'talk', 'tell'],
  ['watch', 'look', 'look at'],
  ['listen', 'listen to', 'hear'],
  ['father', 'dad'],
  ['mother', 'mom'],
  ['grandmother', 'grandma'],
  ['grandfather', 'grandpa'],
  ['bathroom', 'restroom'],
  ['holiday', 'vacation'],
  ['street', 'road', 'way'],
  ['movie', 'film'],
  ['gift', 'present'],
  ['skill', 'technique'],
  ['someday', 'sometime'],
  ['flower', 'blossom'],
  ['draw', 'paint'],
  ['persimmon', 'oyster'],
  ['common', 'normal', 'fair'],
  ['guest', 'customer'],
  ['staff', 'worker', 'employee'],
  ['reach', 'arrive', 'ariive'],
  ['return', 'come back'],
  ['reduce', 'decrease', 'shrink'],
  ['protect', 'save'],
  ['find', 'find out'],
  ['understand', 'realize', 'know'],
  ['think', 'believe', 'guess'],
  ['sure', 'of course', 'course'],
  ['exactly', 'absolutely'],
  ['soon', 'quickly', 'immediately'],
  ['fast', 'rapid'],
  ['set', 'go down', 'sink'],
  ['boat', 'ship'],
  ['morning', 'a.m.'],
  ['afternoon', 'p.m.'],
  ['matter', 'trouble'],
  ['idea', 'opinion'],
  ['cost', 'price'],
  ['hurt', 'damage', 'injured'],
  ['sick', 'disease'],
  ['particular', 'in particular', 'especially'],
  ['scenery', 'view'],
  ['place', 'site', 'space'],
  ['cause', 'reason'],
  ['kid', 'child', 'children'],
  ['woman', 'lady', 'women'],
  ['man', 'men'],
  ['job', 'work'],
  ['class', 'lesson'],
  ['here you are', 'here it is', 'here is'],
  ['can i', 'may i'],
  ['why don\'t we', 'why don\'t you', 'how about'],
  ['~, right?', '~, you know.', '~, don\'t you?'],
  ['scoop', 'scoop up'],
  ['dry', 'drying'],
  ['hard', 'tough', 'difficult'],
  ['easy', 'simple'],
  ['angry', 'get angry with'],
  ['afraid', 'worried'],
  ['alone', 'lonely'],
  ['above', 'over'],
  ['below', 'under'],
  ['near', 'next to', 'beside'],
  ['die', 'dead', 'death'],
  ['explode', 'explosion'],
  ['free', 'for free'],
  ['victory', 'win'],
  ['failure', 'mistake'],
  ['care', 'careful', 'carefully'],
  ['safe', 'safely', 'safety'],
  ['pass', 'pass away'],
  ['cry', 'shout'],
  ['help', 'support'],
  ['drop', 'fall over'],
  ['allow', 'let'],
  ['keep', 'hold'],
  ['take', 'carry', 'bring'],
  ['dish', 'meal'],
  ['tall', 'high'],
  ['smart', 'clever'],
  ['power', 'energy'],
  ['calm', 'peace'],
  ['tired', 'sleepy'],
  ['hungry', 'starving'],
  ['warm', 'hot'],
  ['cold', 'freezing'],
  ['recycle', 'recycled'],
  ['fry', 'fried'],
  ['meaning', 'meaningful'],
  ['weak', 'weaker', 'weaken'],
  ['kind', 'kindly', 'polite', 'gently'],
  ['proud', 'be proud of'],
  ['belong', 'belong to'],
  ['concentrate', 'concentrate on'],
  ['base', 'be based on'],
  ['agree', 'agree with'],
  ['able', 'be able to'],
  ['famous', 'be famous for'],
  ['interested', 'be interested in'],
  ['ready', 'be ready to'],
  ['good at', 'be good at'],
  ['full', 'be full of'],
  ['look like', 'seem'],
  ['use', 'make use of'],
  ['read', 'reading'],
  ['write', 'writing'],
  ['draw', 'drawing'],
  ['swim', 'swimming'],
  ['hike', 'hiking'],
  ['skate', 'skating'],
  ['fish', 'fishing'],
  ['add', 'addition', 'additional'],
  ['explain', 'explanation'],
  ['imagine', 'imagination'],
  ['invent', 'invention', 'inventor'],
  ['communicate', 'communication'],
  ['introduce', 'introduction'],
  ['suggest', 'suggestion'],
  ['announce', 'announcement'],
  ['present', 'presentation'],
  ['compete', 'championship', 'race'],
  ['congratulation', 'congratulations on'],
  ['success', 'successful', 'successfully'],
  ['happy', 'happily'],
  ['cheerful', 'cheerfully', 'bright'],
  ['magic', 'magical'],
  ['emotion', 'emotional'],
  ['science', 'scientific', 'scientist'],
  ['environment', 'environmental'],
  ['history', 'historic'],
  ['drama', 'dramatic'],
  ['face', 'facial'],
  ['friend', 'classmate', 'teammate'],
  ['stop', 'end'],
  ['trip', 'travel', 'tour'],
  ['house', 'home'],
  ['room', 'space'],
  ['trash can', 'garbage'],
  ['diary', 'keep a diary'],
  ['wake', 'wake up'],
  ['rest', 'get rest'],
  ['fall asleep', 'sleep'],
  ['for a while', 'while'],
  ['moment', 'just a moment'],
  ['hold on', 'wait'],
  ['turn down', 'turn off'],
  ['remember', 'memory'],
  ['award', 'prize'],
];

const TERM_TO_GROUP_IDS = new Map<string, number[]>();
CONFUSABLE_GROUPS.forEach((group, groupId) => {
  for (const raw of group) {
    const key = normalizeTermKey(raw);
    if (!key) continue;
    const list = TERM_TO_GROUP_IDS.get(key) ?? [];
    if (!list.includes(groupId)) list.push(groupId);
    TERM_TO_GROUP_IDS.set(key, list);
  }
});

function normalizeTermKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[~〜]/g, '')
    .replace(/\.{2,}|…/g, '')
    .replace(/[.?!,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeMeaningKey(raw: string): string {
  return raw
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[~〜…・、。,.!?\s　「」『』]+/g, '')
    .replace(/^(に|を|が|の|は|で)/g, '')
    .trim();
}

function extractJaGlosses(raw: string): string[] {
  return raw
    .replace(/[（(][^）)]*[）)]/g, '')
    .split(/[、,・／/;；]/)
    .map((g) => g.replace(/[~〜…。「」『』!?！？.\s　]+/g, '').trim())
    .filter((g) => {
      if (g.length < 2) return false;
      if (GENERIC_GLOSS_TOKENS.has(g)) return false;
      // Ignore pure tense descriptions like "eatの過去分詞" or "goの過去形"
      if (/(の過去形|の過去分詞|の複数形|の短縮形|の比較級|の最上級|の変化形)$/.test(g)) return false;
      return true;
    });
}

function sharesReflexivePronounConcept(a: VocabItem, b: VocabItem): boolean {
  const ma = a.fullMeaning;
  const mb = b.fullMeaning;
  if (!ma.includes('自身') || !mb.includes('自身')) return false;
  // Explicitly block あなた自身 / あなたがた自身 (and similar same-pronoun pairs)
  if (ma.includes('あなた') && mb.includes('あなた')) return true;
  if (ma.includes('自分') || mb.includes('自分')) return true;
  if (ma.includes('彼ら') && mb.includes('彼ら')) return true;
  if (ma.includes('私たち') && mb.includes('私たち')) return true;
  return false;
}

export function areVocabConfusable(a: VocabItem, b: VocabItem): boolean {
  if (a.id === b.id) return true;

  // 1. Same English term / baseWord / spoken / accepted form
  const termA = normalizeTermKey(a.baseWord);
  const termB = normalizeTermKey(b.baseWord);
  if (termA && termB && termA === termB) return true;
  const spokenA = normalizeTermKey(a.spoken);
  const spokenB = normalizeTermKey(b.spoken);
  if (spokenA && spokenB && spokenA === spokenB) return true;

  const acceptedA = new Set(a.accepted.map((x) => normalizeTermKey(x)).filter((x) => x.length >= 2));
  for (const x of b.accepted) {
    const key = normalizeTermKey(x);
    if (key.length >= 2 && acceptedA.has(key)) return true;
  }

  // 2. Reflexive pronoun concepts (e.g. yourself <-> yourselves = あなた自身 <-> あなたがた自身)
  if (sharesReflexivePronounConcept(a, b)) return true;

  // 3. Explicit synonym / confusable groups
  const keysA = [normalizeTermKey(a.term), termA, spokenA].filter(Boolean);
  const keysB = [normalizeTermKey(b.term), termB, spokenB].filter(Boolean);
  const groupsA = new Set<number>();
  for (const k of keysA) {
    for (const g of TERM_TO_GROUP_IDS.get(k) ?? []) groupsA.add(g);
  }
  if (groupsA.size > 0) {
    for (const k of keysB) {
      for (const g of TERM_TO_GROUP_IDS.get(k) ?? []) {
        if (groupsA.has(g)) return true;
      }
    }
  }

  // 4. Exact normalized Japanese meaning collision
  const jaA = normalizeMeaningKey(a.meaning);
  const jaB = normalizeMeaningKey(b.meaning);
  if (jaA && jaB && jaA === jaB) return true;

  // 5. Same short display meaning (prevents PairMatch / Choice display collisions like カキ vs カキ)
  const shortA = normalizeMeaningKey(getShortMeaning(a.meaning));
  const shortB = normalizeMeaningKey(getShortMeaning(b.meaning));
  if (shortA && shortB && shortA === shortB) return true;

  // 6. Overlapping meaningful Japanese glosses (e.g. すばらしい, 写真, たぶん, 自転車)
  const glossesA = extractJaGlosses(a.meaning);
  if (glossesA.length > 0) {
    const setA = new Set(glossesA);
    const glossesB = extractJaGlosses(b.meaning);
    for (const g of glossesB) {
      if (setA.has(g)) return true;
    }
  }

  // 7. Identical raw meaning fallback
  if (a.meaning.trim() === b.meaning.trim()) return true;

  return false;
}

export function pickDistractors(target: VocabItem, pool: VocabItem[], count = 3): VocabItem[] {
  const chosen: VocabItem[] = [];
  const usedIds = new Set<string>([target.id]);

  const canPick = (candidate: VocabItem): boolean => {
    if (usedIds.has(candidate.id)) return false;
    if (areVocabConfusable(candidate, target)) return false;
    for (const picked of chosen) {
      if (areVocabConfusable(candidate, picked)) return false;
    }
    return true;
  };

  const tryAdd = (candidates: VocabItem[]) => {
    for (const c of shuffle(candidates)) {
      if (chosen.length >= count) break;
      if (!canPick(c)) continue;
      chosen.push(c);
      usedIds.add(c.id);
    }
  };

  const sameProgram = pool.filter((v) => v.id !== target.id);
  const sameGrade = VOCAB_ITEMS.filter((v) => v.grade === target.grade && v.id !== target.id);
  const samePos = VOCAB_ITEMS.filter((v) => v.id !== target.id && v.pos === target.pos);

  // Prefer same program & same POS, then same grade & same POS, then same POS overall, then any
  // — while NEVER relaxing unambiguity checks!
  tryAdd(sameProgram.filter((v) => v.pos === target.pos));
  tryAdd(sameGrade.filter((v) => v.pos === target.pos));
  tryAdd(samePos);
  tryAdd(sameProgram);
  tryAdd(sameGrade);
  tryAdd(VOCAB_ITEMS);

  return shuffle(chosen);
}

/**
 * Picks up to `count` items that are ALL mutually unambiguous (no duplicates,
 * shared Japanese glosses, reflexive pronoun pairs, or synonyms on the board).
 */
export function pickUnambiguousSet(
  preferred: VocabItem[],
  count: number,
  fallbackPool: VocabItem[] = VOCAB_ITEMS
): VocabItem[] {
  const chosen: VocabItem[] = [];
  const usedIds = new Set<string>();

  const tryFrom = (source: VocabItem[]) => {
    for (const item of source) {
      if (chosen.length >= count) break;
      if (usedIds.has(item.id)) continue;
      if (chosen.some((existing) => areVocabConfusable(existing, item))) continue;
      chosen.push(item);
      usedIds.add(item.id);
    }
  };

  tryFrom(preferred);
  if (chosen.length < count) {
    tryFrom(shuffle(fallbackPool));
  }
  return chosen;
}

export function normalizeInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u2019\u2018`]/g, "'")
    .replace(/[~〜]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[.?!]+$/g, '')
    .trim();
}

export function checkTypingAnswer(item: VocabItem, input: string): boolean {
  const cleaned = normalizeInput(input);
  if (!cleaned) return false;
  return item.accepted.some((ans) => normalizeInput(ans) === cleaned);
}

export function getCanonicalSpelling(item: VocabItem): string {
  // Prefer a clean base typing target without placeholder tildes/parenthetical clutter
  if (item.term.startsWith('24/7')) return '24/7';
  const base = item.baseWord
    .replace(/[~〜]/g, '')
    .replace(/\.{2,}|…/g, '')
    .replace(/^,\s*/, '')
    .replace(/[.?!]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return base || item.spoken;
}

export function buildLetterPatternHint(item: VocabItem): string {
  const target = getCanonicalSpelling(item);
  const words = target.split(' ');
  return words
    .map((w) => {
      if (w.length <= 2) return w[0] + '_'.repeat(Math.max(0, w.length - 1));
      return w[0] + ' ' + '_ '.repeat(w.length - 2).trim() + ' ' + w[w.length - 1];
    })
    .join('   ');
}

export interface DiffChar {
  char: string;
  state: 'match' | 'miss' | 'extra';
}

export function computeCharDiff(expected: string, typed: string): DiffChar[] {
  const e = expected.trim();
  const t = typed.trim();
  const result: DiffChar[] = [];
  const maxLen = Math.max(e.length, t.length);
  for (let i = 0; i < maxLen; i++) {
    const ec = e[i];
    const tc = t[i];
    if (ec !== undefined && tc !== undefined) {
      result.push({
        char: ec,
        state: ec.toLowerCase() === tc.toLowerCase() ? 'match' : 'miss',
      });
    } else if (ec !== undefined) {
      result.push({ char: ec, state: 'miss' });
    } else {
      result.push({ char: tc, state: 'extra' });
    }
  }
  return result;
}

export function buildScrambleChunks(item: VocabItem): { target: string; isPhrase: boolean; chunks: string[] } {
  const canonical = getCanonicalSpelling(item);
  const words = canonical.split(' ').filter(Boolean);
  // Multi-word phrases (3+ words or long phrases): scramble by word chunks so it's fun & fair!
  if (words.length >= 2 && canonical.length > 10) {
    return {
      target: words.join(' '),
      isPhrase: true,
      chunks: ensureShuffled(words),
    };
  }
  // Single word or short 2-word: scramble individual letters (preserving spaces as word boundary cues)
  const chars = canonical.replace(/\s+/g, '').split('');
  return {
    target: canonical.replace(/\s+/g, ''),
    isPhrase: false,
    chunks: ensureShuffled(chars),
  };
}

function ensureShuffled(arr: string[]): string[] {
  if (arr.length <= 1) return [...arr];
  let res = shuffle(arr);
  let tries = 0;
  while (res.join('') === arr.join('') && tries < 6) {
    res = shuffle(arr);
    tries++;
  }
  return res;
}

export function formatProgramLabel(program: string): string {
  const m = program.match(/^(PROGRAM|READING)(\d+)$/);
  if (!m) return program;
  return `${m[1]} ${m[2]}`;
}

export function getShortMeaning(meaning: string): string {
  // Trim very long parenthetical explanations for compact quiz chips when needed
  const clean = meaning.replace(/（[^）]{12,}）/g, '').trim();
  return clean || meaning;
}
