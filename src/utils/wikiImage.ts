import { VocabItem } from '../data/vocabData';

// v4: strict relevance filtering so unrelated people/songs/movies/books never appear!
const STORAGE_PREFIX = 'eigo_photo_v4_';
const memoryCache = new Map<string, string>();
const emptyCache = new Map<string, number>();
const EMPTY_TTL_MS = 120_000;
const inflight = new Map<string, Promise<string | null>>();
const preloadedUrls = new Set<string>();

// Reject non-photo file extensions
const BAD_EXT_PATTERN = /\.(svg|pdf|djvu|tiff?|gif)(\.png)?($|[?#])/i;

// Reject illustrations, icons, logos, diagrams, book covers, posters, graves, stamps, text scans
const BAD_FILENAME_PATTERN =
  /(flag_of_|coat_of_arms|locator_|blank_map|map_of_|commons-logo|wikipedia-logo|wikimedia-logo|wiki_logo|ambox|padlock|disambig|wordmark|pictogram|silhouette|signature|autograph|seal_of_|emblem_of_|poster|book_cover|album_cover|dvd_cover|cover_art|screenshot|manuscript|newspaper|grave|tomb|plaque|memorial|stamp_of|cartoon|drawing|sketch|engraving|comic|manga|anime|painting|illustration|clipart|vector|(^|[_-])(logo|icon|diagram|chart|symbol)([_-]|\.))|\b(flag|map|logo|icon|poster|cover|diagram|cartoon|drawing|illustration)\b/i;

// Reject Wikipedia pages about unrelated pop-culture, people, companies, or administrative places
const IRRELEVANT_DESC_EN =
  /\b(actor|actress|singer|musician|songwriter|rapper|composer|conductor|dj|band|duo|group|footballer|soccer player|baseball player|basketball player|athlete|boxer|wrestler|politician|diplomat|author|writer|novelist|poet|journalist|businessman|executive|director|producer|comedian|youtuber|influencer|character|film|movie|television|tv series|sitcom|episode|album|song|single|ep|mixtape|soundtrack|record label|video game|novel|book|manga|anime|comic|franchise|magazine|newspaper|software|app|website|company|corporation|manufacturer|restaurant chain|airline|brand|bank|university|college|school district|municipality|county|township|parish|village|suburb|neighborhood|electoral|surname|given name|family name|disambiguation|list of|born\s+\d{4}|american|british|japanese|german|french|canadian|australian)\b/i;

const IRRELEVANT_DESC_JA =
  /(俳優|女優|歌手|ミュージシャン|声優|タレント|お笑い|選手|政治家|作家|小説家|漫画家|作曲家|映画|ドラマ|テレビ番組|アニメ|漫画|小説|楽曲|シングル|アルバム|ビデオゲーム|ゲームソフト|登場人物|架空の|企業|会社|ブランド|ソフトウェア|ウェブサイト|雑誌|新聞|曖昧さ回避|一覧|名字|姓|人名|町村|市町村|郡|区|駅$)/;

// Abstract function words / grammar tokens that should NOT be auto-picked for visual quizzes
const SKIP_VISUAL_POS = new Set(['助', '代', '接', '前', '間']);
const ABSTRACT_TERMS = new Set([
  'be', 'is', 'am', 'are', 'was', 'were', 'do', 'does', 'did', 'have', 'has', 'had',
  'will', 'would', 'can', 'could', 'may', 'might', 'shall', 'should', 'must',
  'not', 'no', 'yes', 'very', 'also', 'just', 'only', 'even', 'still', 'already',
  'yet', 'ever', 'never', 'always', 'often', 'sometimes', 'usually', 'soon', 'now',
  'then', 'there', 'here', 'where', 'when', 'why', 'how', 'what', 'which', 'who',
  'whom', 'whose', 'because', 'although', 'though', 'if', 'unless', 'until', 'since',
  'while', 'that', 'this', 'these', 'those', 'some', 'any', 'many', 'much', 'few',
  'little', 'more', 'most', 'less', 'least', 'both', 'either', 'neither', 'each',
  'every', 'other', 'another', 'such', 'same', 'own', 'so', 'too', 'really', 'quite',
  'about', 'above', 'across', 'after', 'against', 'along', 'among', 'around', 'before',
  'behind', 'below', 'between', 'beyond', 'during', 'except', 'inside', 'into', 'near',
  'outside', 'over', 'through', 'toward', 'under', 'with', 'within', 'without',
]);

// Verified Wikipedia titles for unambiguous educational photos
const QUERY_OVERRIDES: Record<string, string> = {
  'camp': 'Camping',
  'party': 'Party',
  'picnic': 'Picnic',
  'amusement park': 'Amusement_park',
  'scarf': 'Scarf',
  'rain(s)': 'Rain',
  'cycle': 'Bicycle',
  'go cycling': 'Cycling',
  'eraser': 'Eraser',
  'shirt': 'Dress_shirt',
  'burger': 'Hamburger',
  'corn dog': 'Corn_dog',
  'cotton candy': 'Cotton_candy',
  'lemonade': 'Lemonade',
  'noodle(s)': 'Noodle',
  'spinach': 'Spinach',
  'cabbage': 'Cabbage',
  'deer': 'Deer',
  'beaver': 'Beaver',
  'forest': 'Forest',
  'onion': 'Onion',
  'potato': 'Potato',
  'potato chip(s)': 'Potato_chip',
  'smartphone': 'Smartphone',
  'tablet': 'Tablet_computer',
  'chess': 'Chess',
  'unicycle': 'Unicycle',
  'boat': 'Boat',
  'apron': 'Apron',
  'honey': 'Honey',
  'camera': 'Camera',
  'postcard': 'Postcard',
  'cafe': 'Café',
  'parfait(s)': 'Parfait',
  'london': 'London',
  'lotus': 'Nelumbo_nucifera',
  'bee': 'Honey_bee',
  'coin': 'Coin',
  'paper clip': 'Paper_clip',
  'fridge': 'Refrigerator',
  'curtain(s)': 'Curtain',
  'guinea pig(s)': 'Guinea_pig',
  'car': 'Car',
  'halloween': 'Halloween',
  'penguin': 'Penguin',
  'firework(s)': 'Fireworks',
  'recorder': 'Recorder_(musical_instrument)',
  'mushroom': 'Mushroom',
  'sea otter': 'Sea_otter',
  'sunflower': 'Helianthus',
  'hamster': 'Hamster',
  'shellfish': 'Shellfish',
  'flying fish': 'Flying_fish',
  'butter': 'Butter',
  'rice': 'Rice',
  'milk': 'Milk',
  'soap': 'Soap',
  'paper crane(s)': 'Orizuru',
  'wine': 'Wine',
  'airplane': 'Airplane',
  'airport': 'Airport',
  'ship': 'Ship',
  'typhoon': 'Typhoon',
  'chicken(s)': 'Chicken',
  'spaceship': 'Spacecraft',
  'moon': 'Moon',
  'earth': 'Earth',
  'astronaut(s)': 'Astronaut',
  'parachute(s)': 'Parachute',
  'banana': 'Banana',
  'cherry': 'Cherry',
  'tomato': 'Tomato',
  'corn': 'Maize',
  'strawberry': 'Strawberry',
  'pineapple': 'Pineapple',
  'peach': 'Peach',
  'grape(s)': 'Grape',
  'koala(s)': 'Koala',
  'lion': 'Lion',
  'turtle(s)': 'Turtle',
  'zebra': 'Zebra',
  'elephant': 'Elephant',
  'butterfly': 'Butterfly',
  'frog(s)': 'Frog',
  'horse': 'Horse',
  'guitar': 'Guitar',
  'piano': 'Piano',
  'bicycle': 'Bicycle',
  'hamburger': 'Hamburger',
  'salad': 'Salad',
  'coffee': 'Coffee',
  'sushi': 'Sushi',
  'cake': 'Cake',
  'steak': 'Steak',
  'sandwich(es)': 'Sandwich',
  'library': 'Library',
  'museum': 'Museum',
  'stadium': 'Stadium',
  'island': 'Island',
  'coral reef': 'Coral_reef',
  'helicopter': 'Helicopter',
  'reindeer': 'Reindeer',
  'aurora': 'Aurora',
  'sleigh': 'Sled',
  'trampoline': 'Trampoline',
  'sweater': 'Sweater',
  't-shirt': 'T-shirt',
  'shrimp': 'Shrimp',
  'wallet': 'Wallet',
  'oyster': 'Oyster',
  'tuna': 'Tuna',
  'flower(s)': 'Flower',
  'book(s)': 'Book',
  'pencil(s)': 'Pencil',
  'notebook(s)': 'Notebook',
  'cup(s)': 'Cup',
  'desk': 'Desk',
  'ski': 'Skiing',
  'skate': 'Ice_skating',
  'curry': 'Curry',
  'soup': 'Soup',
  'map': 'Map',
  'robot': 'Robot',
  'tree(s)': 'Tree',
  'key': 'Key_(lock)',
  'bird': 'Bird',
  'cola': 'Cola',
  'french fries': 'French_fries',
  'orange': 'Orange_(fruit)',
  'cookie(s)': 'Cookie',
  'towel': 'Towel',
  'drone': 'Unmanned_aerial_vehicle',
  'pajama': 'Pajamas',
  'ice hockey': 'Ice_hockey',
  'hospital(s)': 'Hospital',
  'bike': 'Bicycle',
  'park': 'Park',
  'bag': 'Bag',
  'bus': 'Bus',
  'train': 'Train',
  'carrot(s)': 'Carrot',
  'suitcase': 'Suitcase',
  'eel': 'Eel',
  'chair(s)': 'Chair',
  'window': 'Window',
  'cream puff': 'Profiterole',
  'cherry blossom(s)': 'Cherry_blossom',
  'run': 'Running',
  'swim': 'Swimming',
  'read': 'Reading',
  'write': 'Writing',
  'eat': 'Eating',
  'drink': 'Drinking',
  'sleep': 'Sleep',
  'sing': 'Singing',
  'dance': 'Dance',
  'cook': 'Cooking',
  'study': 'Studying',
  'walk': 'Walking',
  'jump': 'Jumping',
  'smile': 'Smile',
  'laugh': 'Laughter',
  'cry': 'Crying',
  'spring': 'Spring_(season)',
  'summer': 'Summer',
  'autumn': 'Autumn',
  'fall': 'Autumn',
  'winter': 'Winter',
  'sunny': 'Sunshine',
  'rainy': 'Rain',
  'snowy': 'Snow',
  'cloudy': 'Cloud',
  'windy': 'Wind',
  'clean': 'Cleaning',
  'soccer': 'Association_football',
  'football': 'Association_football',
  'baseball': 'Baseball',
  'basketball': 'Basketball',
  'tennis': 'Tennis',
  'volleyball': 'Volleyball',
  'badminton': 'Badminton',
  'school': 'School',
  'classroom': 'Classroom',
  'teacher': 'Teacher',
  'student': 'Student',
  'dog': 'Dog',
  'cat': 'Cat',
  'rabbit': 'Rabbit',
  'bear': 'Bear',
  'monkey': 'Monkey',
  'tiger': 'Tiger',
  'panda': 'Giant_panda',
  'dolphin': 'Dolphin',
  'whale': 'Whale',
  'apple': 'Apple',
  'bread': 'Bread',
  'egg': 'Egg_as_food',
  'tea': 'Tea',
  'water': 'Water',
  'mountain': 'Mountain',
  'river': 'River',
  'sea': 'Sea',
  'ocean': 'Ocean',
  'beach': 'Beach',
  'sky': 'Sky',
  'star': 'Star',
  'sun': 'Sun',
  'cloud': 'Cloud',
  'snow': 'Snow',
  'rainbow': 'Rainbow',
  'fire': 'Fire',
  'bridge': 'Bridge',
  'station': 'Train_station',
  'restaurant': 'Restaurant',
  'supermarket': 'Supermarket',
  'bakery': 'Bakery',
  'zoo': 'Zoo',
  'aquarium': 'Aquarium',
  'temple': 'Temple',
  'shrine': 'Shinto_shrine',
  'castle': 'Castle',
  'hotel': 'Hotel',
  'kitchen': 'Kitchen',
  'bedroom': 'Bedroom',
  'bathroom': 'Bathroom',
  'garden': 'Garden',
  'house': 'House',
  'room': 'Room',
  'door': 'Door',
  'table': 'Table_(furniture)',
  'bed': 'Bed',
  'clock': 'Clock',
  'watch': 'Watch',
  'umbrella': 'Umbrella',
  'shoes': 'Shoe',
  'shoe': 'Shoe',
  'hat': 'Hat',
  'glasses': 'Glasses',
  'phone': 'Mobile_phone',
  'computer': 'Computer',
  'television': 'Television',
  'tv': 'Television',
  'newspaper': 'Newspaper',
  'letter': 'Letter_(message)',
  'gift': 'Gift',
  'present': 'Gift',
  'money': 'Money',
  'ticket': 'Ticket',
  'passport': 'Passport',
  'festival': 'Festival',
  'birthday': 'Birthday',
  'christmas': 'Christmas',
  'world': 'Earth',
  'japan': 'Japan',
  'kyoto': 'Kyoto',
  'tokyo': 'Tokyo',
  'time': 'Clock',
  'date': 'Calendar',
  'week': 'Calendar',
  'year': 'Calendar',
  'month': 'Calendar',
};

function getFilenameFromUrl(url: string): string {
  const pathPart = url.split('?')[0].split('#')[0];
  const last = pathPart.split('/').pop() ?? '';
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

function isLikelyPhotoUrl(url: string | undefined | null): url is string {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  if (BAD_EXT_PATTERN.test(url)) return false;
  const filename = getFilenameFromUrl(url);
  if (BAD_FILENAME_PATTERN.test(filename)) return false;
  return true;
}

function isSafeTitle(title: string): boolean {
  if (BAD_EXT_PATTERN.test(title)) return false;
  return !BAD_FILENAME_PATTERN.test(title);
}

// Check whether a word is concrete/imageable enough for the visual photo quiz
export function isVisualQuizFriendly(item: VocabItem): boolean {
  const key = item.term.trim().toLowerCase();
  const baseKey = item.baseWord.trim().toLowerCase();
  if (QUERY_OVERRIDES[key] || QUERY_OVERRIDES[baseKey]) return true;
  if (ABSTRACT_TERMS.has(baseKey)) return false;
  if (SKIP_VISUAL_POS.has(item.pos)) return false;
  if (/[~〜?!]/.test(item.term)) return false;
  if (item.baseWord.trim().split(/\s+/).length > 2) return false;
  return item.pos.includes('名');
}

export function canFetchWebPhoto(item: VocabItem): boolean {
  return isVisualQuizFriendly(item);
}

function hasOverride(item: VocabItem): boolean {
  const key = item.term.trim().toLowerCase();
  const baseKey = item.baseWord.trim().toLowerCase();
  return Boolean(QUERY_OVERRIDES[key] || QUERY_OVERRIDES[baseKey]);
}

function getCacheKey(item: VocabItem): string {
  return item.id || item.term.trim().toLowerCase();
}

function cleanEnglishQuery(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[~〜…\.?!,"'’`]/g, ' ')
    .replace(/^(to|a|an|the)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getPrimaryEnglishQuery(item: VocabItem): string {
  const key = item.term.trim().toLowerCase();
  const baseKey = item.baseWord.trim().toLowerCase();
  if (QUERY_OVERRIDES[key]) return QUERY_OVERRIDES[key].replace(/_/g, ' ');
  if (QUERY_OVERRIDES[baseKey]) return QUERY_OVERRIDES[baseKey].replace(/_/g, ' ');
  return cleanEnglishQuery(item.baseWord) || cleanEnglishQuery(item.term);
}

function getJapaneseQuery(item: VocabItem): string {
  return (item.meaning || item.fullMeaning || '')
    .split(/[、,／\/・;；\n（(]/)[0]
    .replace(/[~〜…\.?!「」『』]/g, '')
    .replace(/(する|した|している|される|になる|がある|のこと)$/, '')
    .trim();
}

function getWikiTitle(item: VocabItem): string {
  const key = item.term.trim().toLowerCase();
  const baseKey = item.baseWord.trim().toLowerCase();
  if (QUERY_OVERRIDES[key]) return QUERY_OVERRIDES[key];
  if (QUERY_OVERRIDES[baseKey]) return QUERY_OVERRIDES[baseKey];
  return cleanEnglishQuery(item.baseWord || item.term).replace(/\s+/g, '_');
}

function normalizeToken(s: string): string {
  return s
    .replace(/\([^)]*\)/g, '')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function titleMatchesQuery(pageTitle: string, query: string): boolean {
  const pt = normalizeToken(pageTitle);
  const q = normalizeToken(query);
  if (!pt || !q) return false;
  if (pt === q) return true;
  if (pt === `${q}s` || pt === `${q}es` || `${pt}s` === q || `${pt}es` === q) return true;
  return false;
}

function isRelevantDescription(lang: 'en' | 'ja', desc: string | undefined, item: VocabItem): boolean {
  if (!desc) return true;
  if (hasOverride(item)) return true;
  const meaning = item.fullMeaning || '';
  if (lang === 'en') {
    if (IRRELEVANT_DESC_EN.test(desc)) {
      // Allow place/country/city descriptions only if the Japanese meaning is a place
      if (/(国|市|町|都|県|州|島|地名|駅|川|山|海)/.test(meaning) && /\b(city|country|island|river|mountain|capital)\b/i.test(desc)) {
        return true;
      }
      return false;
    }
    return true;
  }
  return !IRRELEVANT_DESC_JA.test(desc);
}

function preloadBrowserImage(url: string): Promise<void> {
  if (preloadedUrls.has(url) || typeof Image === 'undefined') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'sync';
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      preloadedUrls.add(url);
      resolve();
    };
    const timer = window.setTimeout(done, 3000);
    img.onload = () => {
      window.clearTimeout(timer);
      done();
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      done();
    };
    img.src = url;
    if (img.complete) {
      window.clearTimeout(timer);
      done();
    }
  });
}

// Stage 1: English Wikipedia REST Summary with description relevance guard
async function fetchFromWikiSummary(
  title: string,
  item: VocabItem
): Promise<{ url: string | null; ok: boolean }> {
  if (!title) return { url: null, ok: true };
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const res = await fetch(url, { mode: 'cors' });
    if (res.status === 404) return { url: null, ok: true };
    if (!res.ok) return { url: null, ok: false };
    const data = (await res.json()) as {
      type?: string;
      title?: string;
      description?: string;
      extract?: string;
      thumbnail?: { source?: string };
    };
    if (data.type === 'disambiguation') return { url: null, ok: true };
    const desc = `${data.description ?? ''}`;
    if (!isRelevantDescription('en', desc, item)) return { url: null, ok: true };
    if (isLikelyPhotoUrl(data.thumbnail?.source)) return { url: data.thumbnail.source, ok: true };
    return { url: null, ok: true };
  } catch {
    return { url: null, ok: false };
  }
}

interface WikiPageResult {
  index?: number;
  title?: string;
  description?: string;
  thumbnail?: { source?: string; width?: number; height?: number };
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
    width?: number;
    height?: number;
  }>;
}

// Stage 2: Strict Wikipedia Search + PageImages (checks exact/plural title match + description!)
async function fetchFromWikiSearch(
  lang: 'en' | 'ja',
  query: string,
  item: VocabItem
): Promise<{ url: string | null; ok: boolean }> {
  if (!query) return { url: null, ok: true };
  try {
    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: query,
      gsrnamespace: '0',
      gsrlimit: '6',
      prop: 'pageimages|description',
      piprop: 'thumbnail',
      pithumbsize: '500',
      format: 'json',
      origin: '*',
    });
    const res = await fetch(`https://${lang}.wikipedia.org/w/api.php?${params.toString()}`, {
      mode: 'cors',
    });
    if (!res.ok) return { url: null, ok: false };
    const data = (await res.json()) as {
      query?: { pages?: Record<string, WikiPageResult> };
    };
    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    const matching = pages.filter((p) => {
      if (!p.title || !isLikelyPhotoUrl(p.thumbnail?.source)) return false;
      if (!titleMatchesQuery(p.title, query)) return false;
      return isRelevantDescription(lang, p.description, item);
    });

    const jpeg = matching.find((p) => /\.jpe?g/i.test(p.thumbnail?.source ?? ''));
    return { url: jpeg?.thumbnail?.source ?? matching[0]?.thumbnail?.source ?? null, ok: true };
  } catch {
    return { url: null, ok: false };
  }
}

// Stage 3: Strict Wikimedia Commons Photo Search (filename MUST contain the target English word!)
async function fetchFromCommonsPhotos(query: string): Promise<{ url: string | null; ok: boolean }> {
  if (!query || query.length < 3) return { url: null, ok: true };
  try {
    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: `intitle:"${query}" filetype:bitmap`,
      gsrnamespace: '6',
      gsrlimit: '8',
      prop: 'imageinfo',
      iiprop: 'url|mime|size',
      iiurlwidth: '500',
      format: 'json',
      origin: '*',
    });
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      mode: 'cors',
    });
    if (!res.ok) return { url: null, ok: false };
    const data = (await res.json()) as {
      query?: { pages?: Record<string, WikiPageResult> };
    };
    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    const qLower = query.toLowerCase();
    const wordRegex = new RegExp(`(^|[^a-z])${qLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?([^a-z]|$)`, 'i');

    const candidates: Array<{ url: string; isJpeg: boolean }> = [];
    for (const page of pages) {
      const title = page.title ?? '';
      if (!isSafeTitle(title)) continue;
      if (!wordRegex.test(title.replace(/^File:/i, '').replace(/[_-]/g, ' '))) continue;
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = info.mime ?? '';
      if (mime !== 'image/jpeg' && mime !== 'image/webp') continue;
      const w = info.width ?? 0;
      const h = info.height ?? 0;
      if (w < 240 || h < 160) continue;
      const ratio = w / h;
      if (ratio > 2.6 || ratio < 0.45) continue;
      const src = info.thumburl || info.url;
      if (!isLikelyPhotoUrl(src)) continue;
      candidates.push({ url: src, isJpeg: true });
    }

    return { url: candidates[0]?.url ?? null, ok: true };
  } catch {
    return { url: null, ok: false };
  }
}

export function getCachedVocabPhoto(item: VocabItem): string | null | undefined {
  const key = getCacheKey(item);
  if (memoryCache.has(key)) {
    return memoryCache.get(key)!;
  }

  const emptyAt = emptyCache.get(key);
  if (emptyAt !== undefined && Date.now() - emptyAt < EMPTY_TTL_MS) {
    return null;
  }

  try {
    const cached = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (cached && isLikelyPhotoUrl(cached)) {
      memoryCache.set(key, cached);
      return cached;
    }
  } catch {
    // ignore storage errors
  }

  return undefined;
}

export function clearPhotoCacheForItem(item: VocabItem): void {
  const key = getCacheKey(item);
  memoryCache.delete(key);
  emptyCache.delete(key);
  try {
    sessionStorage.removeItem(STORAGE_PREFIX + key);
  } catch {
    // ignore
  }
}

export async function fetchVocabPhoto(item: VocabItem): Promise<string | null> {
  if (!isVisualQuizFriendly(item)) {
    return null;
  }

  const syncVal = getCachedVocabPhoto(item);
  if (syncVal !== undefined) return syncVal;

  const key = getCacheKey(item);
  if (inflight.has(key)) {
    return inflight.get(key)!;
  }

  const req = (async () => {
    const title = getWikiTitle(item);
    const enQuery = getPrimaryEnglishQuery(item);
    const jaQuery = getJapaneseQuery(item);

    let src: string | null = null;
    let allOk = true;

    // 1. Exact English Wikipedia summary (verified against irrelevant people/media descriptions)
    if (!src && title) {
      const r = await fetchFromWikiSummary(title, item);
      src = r.url;
      allOk = allOk && r.ok;
    }
    // 2. Strict Japanese Wikipedia search (matches Japanese meaning directly — very accurate!)
    if (!src && jaQuery) {
      const r = await fetchFromWikiSearch('ja', jaQuery, item);
      src = r.url;
      allOk = allOk && r.ok;
    }
    // 3. Strict English Wikipedia search (exact/plural title match + description guard)
    if (!src && enQuery) {
      const r = await fetchFromWikiSearch('en', enQuery, item);
      src = r.url;
      allOk = allOk && r.ok;
    }
    // 4. Strict Wikimedia Commons photo search (exact word in filename, JPEG/WebP only)
    if (!src && enQuery && hasOverride(item)) {
      const r = await fetchFromCommonsPhotos(enQuery);
      src = r.url;
      allOk = allOk && r.ok;
    }

    if (src) {
      memoryCache.set(key, src);
      emptyCache.delete(key);
      try {
        sessionStorage.setItem(STORAGE_PREFIX + key, src);
      } catch {
        // ignore quota errors
      }
      await preloadBrowserImage(src);
    } else if (allOk) {
      emptyCache.set(key, Date.now());
    }

    inflight.delete(key);
    return src;
  })();

  inflight.set(key, req);
  return req;
}

export async function preloadVocabPhotos(items: VocabItem[]): Promise<void> {
  const unique: VocabItem[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (!isVisualQuizFriendly(item)) continue;
    const key = getCacheKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    if (getCachedVocabPhoto(item) !== undefined) continue;
    unique.push(item);
  }
  if (unique.length === 0) return;

  const concurrency = 3;
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, unique.length) }, async () => {
    while (cursor < unique.length) {
      const current = unique[cursor++];
      const url = await fetchVocabPhoto(current);
      if (url) await preloadBrowserImage(url);
    }
  });
  await Promise.allSettled(workers);
}
