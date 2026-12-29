import { VocabItem } from './vocabData';

export type SceneTheme =
  | 'sky'
  | 'nature'
  | 'food'
  | 'ocean'
  | 'space'
  | 'sport'
  | 'travel'
  | 'music'
  | 'home'
  | 'school'
  | 'money'
  | 'emotion'
  | 'time'
  | 'body'
  | 'eco'
  | 'festival'
  | 'tech'
  | 'social'
  | 'weather';

export type SceneIconKey =
  | 'rocket'
  | 'moon'
  | 'globe'
  | 'flame'
  | 'wind'
  | 'rain'
  | 'sun'
  | 'thermometer'
  | 'tent'
  | 'trees'
  | 'leaf'
  | 'flower'
  | 'bug'
  | 'bird'
  | 'fish'
  | 'paw'
  | 'shell'
  | 'utensils'
  | 'coffee'
  | 'apple'
  | 'cookie'
  | 'soup'
  | 'bike'
  | 'plane'
  | 'ship'
  | 'car'
  | 'map'
  | 'compass'
  | 'flag'
  | 'trophy'
  | 'medal'
  | 'target'
  | 'camera'
  | 'music'
  | 'guitar'
  | 'mic'
  | 'headphones'
  | 'volume'
  | 'smartphone'
  | 'tablet'
  | 'cpu'
  | 'zap'
  | 'lightbulb'
  | 'book'
  | 'pen'
  | 'eraser'
  | 'graduation'
  | 'wallet'
  | 'coins'
  | 'tag'
  | 'gift'
  | 'bag'
  | 'shirt'
  | 'crown'
  | 'home'
  | 'bed'
  | 'bath'
  | 'building'
  | 'store'
  | 'clock'
  | 'calendar'
  | 'mail'
  | 'message'
  | 'heart'
  | 'smile'
  | 'frown'
  | 'meh'
  | 'star'
  | 'sparkles'
  | 'party'
  | 'ticket'
  | 'eye'
  | 'ear'
  | 'hand'
  | 'brain'
  | 'footprint'
  | 'recycle'
  | 'droplet'
  | 'waves'
  | 'mountain'
  | 'umbrella'
  | 'shield'
  | 'wrench'
  | 'puzzle'
  | 'search'
  | 'users'
  | 'user'
  | 'alert'
  | 'check'
  | 'help'
  | 'plane-takeoff'
  | 'scissors'
  | 'paperclip'
  | 'layers'
  | 'scale'
  | 'bomb'
  | 'anchor'
  | 'bed-double'
  | 'door'
  | 'fridge'
  | 'lamp'
  | 'wine';

export interface VisualScene {
  theme: SceneTheme;
  icon: SceneIconKey;
  label: string; // concise Japanese visual category hint (never reveals exact target meaning verbatim when guessing)
  badge?: string; // 1 short non-spoiler visual clue symbol or scene tag
  isExact: boolean; // true when hand-mapped to a concrete object/scene
}

// Curated hand-mapped visual scenes for concrete Grade 2 terms!
const EXACT_MAP: Record<string, Omit<VisualScene, 'isExact'>> = {
  // PROGRAM 1
  'camp': { theme: 'nature', icon: 'tent', label: 'アウトドア', badge: '屋外で泊まる' },
  'party': { theme: 'festival', icon: 'party', label: 'お祝い', badge: 'みんなで楽しむ' },
  'picnic': { theme: 'nature', icon: 'trees', label: 'アウトドア', badge: '外でお弁当' },
  'amusement park': { theme: 'festival', icon: 'sparkles', label: 'お出かけ', badge: '乗り物がいっぱい' },
  'money': { theme: 'money', icon: 'coins', label: 'お金・買い物', badge: '支払い' },
  'quiz': { theme: 'school', icon: 'help', label: '学校・テスト', badge: '短い問題' },
  'plan(s)': { theme: 'time', icon: 'calendar', label: 'スケジュール', badge: 'これからの約束' },
  'late': { theme: 'time', icon: 'clock', label: '時間', badge: 'まに合わない' },
  'soon': { theme: 'time', icon: 'clock', label: '時間', badge: 'もうすぐ' },
  'cry, cried': { theme: 'emotion', icon: 'frown', label: '気持ち・動作', badge: 'なみだ' },
  'worried': { theme: 'emotion', icon: 'alert', label: '気持ち', badge: 'ハラハラ' },
  'hope': { theme: 'emotion', icon: 'star', label: '気持ち', badge: '願いをこめる' },
  'overseas': { theme: 'travel', icon: 'globe', label: '世界・旅', badge: '海のむこう' },
  'text': { theme: 'tech', icon: 'message', label: '連絡', badge: 'スマホで送る' },
  'child': { theme: 'social', icon: 'user', label: '人', badge: '小さな人' },
  'under water': { theme: 'ocean', icon: 'waves', label: '自然・海', badge: '水面の下' },
  'gray': { theme: 'sky', icon: 'layers', label: '色', badge: '白と黒の間' },
  'move': { theme: 'home', icon: 'home', label: 'くらし', badge: '別の家へ' },
  'keep in touch': { theme: 'tech', icon: 'mail', label: '連絡', badge: 'つながり続ける' },

  // PROGRAM 2
  'africa': { theme: 'travel', icon: 'globe', label: '地域', badge: '大陸の名前' },
  'scarf': { theme: 'home', icon: 'shirt', label: '身につける物', badge: '首にまく' },
  'flag': { theme: 'sport', icon: 'flag', label: '応援・印', badge: '風になびく' },
  'hit': { theme: 'sport', icon: 'target', label: 'スポーツ', badge: 'ボールをとらえる' },
  'home run': { theme: 'sport', icon: 'trophy', label: '野球', badge: '特大の一打' },
  'cycle': { theme: 'sport', icon: 'bike', label: '乗り物・運動', badge: 'ペダルをこぐ' },
  'go cycling': { theme: 'sport', icon: 'bike', label: '運動', badge: '二輪で走る' },
  'rain(s)': { theme: 'weather', icon: 'rain', label: '天気', badge: '空から水つぶ' },
  'eraser': { theme: 'school', icon: 'eraser', label: '文房具', badge: '文字を消す' },
  'shirt': { theme: 'home', icon: 'shirt', label: '衣類', badge: '上半身に着る' },
  'championship': { theme: 'sport', icon: 'trophy', label: '大会', badge: '頂点を決める' },
  'university': { theme: 'school', icon: 'graduation', label: '学校', badge: '高校の次の学び' },
  'coach(ed)': { theme: 'sport', icon: 'users', label: 'スポーツ', badge: '選手を導く' },
  'peace': { theme: 'social', icon: 'shield', label: '社会', badge: '争いのない状態' },
  'teach': { theme: 'school', icon: 'book', label: '学び', badge: '伝える・導く' },
  'learn': { theme: 'school', icon: 'graduation', label: '学び', badge: '身につける' },
  'goal(s)': { theme: 'sport', icon: 'target', label: '目標・競技', badge: 'めざす地点' },
  'tool': { theme: 'tech', icon: 'wrench', label: '道具', badge: '作業に使う' },
  'swimming': { theme: 'ocean', icon: 'waves', label: 'スポーツ', badge: 'プール・海' },
  'field day': { theme: 'sport', icon: 'flag', label: '学校行事', badge: '校庭で競技' },
  'contest': { theme: 'sport', icon: 'medal', label: 'イベント', badge: 'きそい合う' },
  'forecast': { theme: 'weather', icon: 'sun', label: '天気', badge: 'あしたの空もよう' },
  'windy': { theme: 'weather', icon: 'wind', label: '天気', badge: 'ビュービュー' },
  'coat': { theme: 'home', icon: 'shirt', label: '衣類', badge: '冬の上着' },
  'raincoat': { theme: 'weather', icon: 'umbrella', label: '雨具', badge: 'ぬれない上着' },
  'temperature': { theme: 'weather', icon: 'thermometer', label: '気象', badge: 'あつさ・さむさ' },
  'degree(s)': { theme: 'weather', icon: 'thermometer', label: '単位', badge: '温度のめもり' },
  'burger': { theme: 'food', icon: 'utensils', label: '食べ物', badge: 'バンズではさむ' },
  'healthy': { theme: 'body', icon: 'heart', label: 'からだ', badge: '元気がいい' },
  'history': { theme: 'school', icon: 'book', label: '教科', badge: 'むかしの出来事' },
  'power': { theme: 'tech', icon: 'zap', label: 'エネルギー', badge: '強いエネルギー' },
  'person': { theme: 'social', icon: 'user', label: 'ひと', badge: '1人のにんげん' },

  // PROGRAM 3
  'bowl': { theme: 'food', icon: 'soup', label: '食器・料理', badge: '深い器' },
  'festival': { theme: 'festival', icon: 'party', label: '行事', badge: '屋台や音楽' },
  'shoe(s)': { theme: 'home', icon: 'footprint', label: '身につける物', badge: '足にはく' },
  'racket': { theme: 'sport', icon: 'target', label: 'スポーツ道具', badge: 'テニスなどで振る' },
  'present': { theme: 'festival', icon: 'gift', label: 'イベント', badge: 'リボンをかけて渡す' },
  'garden': { theme: 'nature', icon: 'flower', label: '植物・場所', badge: '花を育てる場所' },
  'cheese': { theme: 'food', icon: 'cookie', label: '食べ物', badge: '乳製品' },
  'corn dog': { theme: 'food', icon: 'utensils', label: '屋台の食べ物', badge: 'くしにささる' },
  'cotton candy': { theme: 'festival', icon: 'sparkles', label: '屋台のスイーツ', badge: 'ふわふわ甘い' },
  'lemonade': { theme: 'food', icon: 'coffee', label: '飲み物', badge: 'すっぱい黄色' },
  'spinach': { theme: 'nature', icon: 'leaf', label: '野菜', badge: '濃い緑の葉' },
  'cabbage': { theme: 'nature', icon: 'leaf', label: '野菜', badge: 'まるい葉野菜' },
  'noodle(s)': { theme: 'food', icon: 'soup', label: '食べ物', badge: '長くゆでる' },
  'farmer(s)': { theme: 'nature', icon: 'trees', label: '仕事', badge: '作物を育てる' },
  'spicy': { theme: 'food', icon: 'flame', label: '味', badge: 'ピリッと刺激' },
  'topping(s)': { theme: 'food', icon: 'sparkles', label: '料理', badge: '上にのせる具' },
  'flour': { theme: 'food', icon: 'layers', label: '食材', badge: 'パンや麺のもと' },
  'bean sprout(s)': { theme: 'nature', icon: 'leaf', label: '野菜', badge: '白く細い芽' },
  'roast': { theme: 'food', icon: 'flame', label: '調理', badge: 'こんがり焼く' },
  'sell': { theme: 'money', icon: 'tag', label: 'お店', badge: 'お金と引き換えに' },
  'earn': { theme: 'money', icon: 'coins', label: '仕事', badge: '働いて得る' },
  'donate': { theme: 'social', icon: 'heart', label: '思いやり', badge: '役立ててもらう' },
  'smell': { theme: 'body', icon: 'wind', label: '感覚', badge: '鼻で感じる' },
  'taste': { theme: 'food', icon: 'utensils', label: '感覚', badge: '舌で感じる' },
  'wait': { theme: 'time', icon: 'clock', label: '行動', badge: 'その場で止まる' },
  'job': { theme: 'social', icon: 'wrench', label: 'くらし', badge: '日々の働き' },
  'white': { theme: 'sky', icon: 'sparkles', label: '色', badge: '雪のように明るい' },

  // PROGRAM 4
  'footprint(s)': { theme: 'nature', icon: 'footprint', label: '発見', badge: '歩いたあとの印' },
  'deer': { theme: 'nature', icon: 'paw', label: '動物', badge: '角をもつ森の動物' },
  'guitarist': { theme: 'music', icon: 'guitar', label: '音楽', badge: '弦を弾く人' },
  'volume': { theme: 'music', icon: 'volume', label: '音', badge: '音の大きさ' },
  'potato chip(s)': { theme: 'food', icon: 'cookie', label: 'スナック', badge: 'パリパリ塩味' },
  'smartphone': { theme: 'tech', icon: 'smartphone', label: '電子機器', badge: 'ポケットの端末' },
  'head': { theme: 'body', icon: 'user', label: 'からだ', badge: '体のいちばん上' },
  'hike, hiking': { theme: 'nature', icon: 'mountain', label: 'アウトドア', badge: '山や森を歩く' },
  'hiking': { theme: 'nature', icon: 'mountain', label: 'アウトドア', badge: '自然歩き' },
  'go hiking': { theme: 'nature', icon: 'mountain', label: 'アウトドア', badge: 'リュックを背負う' },
  'forest': { theme: 'nature', icon: 'trees', label: '自然', badge: '木がたくさん' },
  'garbage': { theme: 'eco', icon: 'recycle', label: '環境', badge: 'いらなくなった物' },
  'beaver': { theme: 'nature', icon: 'paw', label: '動物', badge: '川にダムを作る' },
  'dam(s)': { theme: 'ocean', icon: 'waves', label: '建築・自然', badge: '水をせき止める' },
  'build': { theme: 'home', icon: 'building', label: '行動', badge: '組み立てて作る' },
  'engineer(s)': { theme: 'tech', icon: 'wrench', label: '仕事', badge: '機械や建物を設計' },
  'school trip': { theme: 'travel', icon: 'map', label: '学校行事', badge: 'クラスで旅' },
  'noise': { theme: 'music', icon: 'volume', label: '音', badge: 'うるさい響き' },
  'go to bed': { theme: 'home', icon: 'bed', label: '生活', badge: '夜の習慣' },
  'snack(s)': { theme: 'food', icon: 'cookie', label: '食べ物', badge: 'ちょっとした間食' },
  'sad': { theme: 'emotion', icon: 'frown', label: '気持ち', badge: '元気がない顔' },
  'glad': { theme: 'emotion', icon: 'smile', label: '気持ち', badge: 'ニコッとする' },
  'table': { theme: 'home', icon: 'layers', label: '家具・お店', badge: '食事をする台' },
  'onion': { theme: 'nature', icon: 'leaf', label: '野菜', badge: '切ると涙が出る' },
  'potato': { theme: 'food', icon: 'apple', label: '野菜', badge: '土の中で育つ' },
  'earth': { theme: 'space', icon: 'globe', label: '宇宙・自然', badge: '私たちの住む星' },
  'exercise': { theme: 'sport', icon: 'target', label: '健康', badge: '体を動かす' },
  'machine(s)': { theme: 'tech', icon: 'cpu', label: '道具', badge: '自動で動く装置' },
  'protect': { theme: 'eco', icon: 'shield', label: '行動', badge: '守ること' },
  'rule(s)': { theme: 'school', icon: 'shield', label: '決まり', badge: '守る約束' },
  'clear': { theme: 'weather', icon: 'sun', label: '天気', badge: '雲がほとんどない' },

  // PROGRAM 5
  'tablet': { theme: 'tech', icon: 'tablet', label: '電子機器', badge: '大きなタッチ画面' },
  'chess': { theme: 'sport', icon: 'crown', label: 'ゲーム', badge: '盤上の頭脳戦' },
  'athlete': { theme: 'sport', icon: 'medal', label: '人', badge: '競技で戦う人' },
  'unicycle': { theme: 'sport', icon: 'bike', label: '乗り物', badge: '車輪がひとつ' },
  'boat': { theme: 'ocean', icon: 'ship', label: '乗り物', badge: '水の上にうかぶ' },
  'apron': { theme: 'food', icon: 'shirt', label: '衣類', badge: '料理で着ける' },
  'paper': { theme: 'school', icon: 'layers', label: '文房具', badge: '書いたり折ったり' },
  'shelves': { theme: 'home', icon: 'layers', label: '家具', badge: '物をならべる段' },
  'shelf': { theme: 'home', icon: 'layers', label: '家具', badge: '本や商品を置く' },
  'waiting room': { theme: 'home', icon: 'clock', label: '場所', badge: '順番まで座る部屋' },
  'lonely': { theme: 'emotion', icon: 'frown', label: '気持ち', badge: 'ひとりぼっち' },
  'nap': { theme: 'home', icon: 'bed', label: '休息', badge: '短い眠り' },
  'asleep': { theme: 'home', icon: 'moon', label: '状態', badge: 'ぐっすり夢の中' },
  'fall asleep': { theme: 'home', icon: 'moon', label: '行動', badge: 'うつらうつら…' },
  'nursery school': { theme: 'school', icon: 'home', label: '施設', badge: '小さな子の園' },
  'honey': { theme: 'food', icon: 'droplet', label: '食べ物', badge: 'ハチが作る甘い液' },
  'heat': { theme: 'weather', icon: 'flame', label: '温度', badge: 'あたたかい・熱い' },
  'camera': { theme: 'tech', icon: 'camera', label: '道具', badge: 'パシャッと撮る' },
  'flash': { theme: 'tech', icon: 'zap', label: 'カメラ', badge: '一瞬ピカッと光る' },
  'balance': { theme: 'sport', icon: 'scale', label: '感覚', badge: '左右のつり合い' },
  'postcard': { theme: 'travel', icon: 'mail', label: '手紙', badge: '旅先から送る' },
  'send': { theme: 'travel', icon: 'mail', label: '行動', badge: '相手にとどける' },
  'color': { theme: 'festival', icon: 'sparkles', label: '見た目', badge: '赤・青・黄など' },
  'future': { theme: 'time', icon: 'rocket', label: '時間', badge: 'これから先の時代' },

  // PROGRAM 6
  'cafe': { theme: 'food', icon: 'coffee', label: 'お店', badge: '飲み物と軽食' },
  'mt.': { theme: 'nature', icon: 'mountain', label: '地形', badge: '高い山' },
  'parfait(s)': { theme: 'food', icon: 'sparkles', label: 'スイーツ', badge: '背の高いグラス' },
  'london': { theme: 'travel', icon: 'map', label: '都市', badge: 'イギリスの首都' },
  'tall': { theme: 'body', icon: 'mountain', label: '特徴', badge: '縦に長い' },
  'lotus': { theme: 'nature', icon: 'flower', label: '植物', badge: '池にうかぶ花' },
  'leaf': { theme: 'nature', icon: 'leaf', label: '植物', badge: '木の枝につく' },
  'leaves': { theme: 'nature', icon: 'leaf', label: '植物', badge: 'たくさんの緑' },
  'raindrop(s)': { theme: 'weather', icon: 'droplet', label: '天気', badge: 'ポツンと落ちる' },
  'yogurt': { theme: 'food', icon: 'soup', label: '食べ物', badge: '白くてなめらか' },
  'pet': { theme: 'nature', icon: 'paw', label: '動物', badge: '家でかわいがる' },
  'icy': { theme: 'weather', icon: 'wind', label: '状態', badge: 'ツルツル凍る' },
  'paw(s)': { theme: 'nature', icon: 'paw', label: '動物', badge: 'ネコやイヌの足' },
  'invention': { theme: 'tech', icon: 'lightbulb', label: '科学', badge: '新しいひらめき' },
  'inspiration': { theme: 'tech', icon: 'lightbulb', label: '思考', badge: 'ピン！とくる' },
  'sail(ing)': { theme: 'ocean', icon: 'ship', label: '海', badge: '風をうけて進む' },
  'sea': { theme: 'ocean', icon: 'waves', label: '自然', badge: '広くて青い水' },
  'bee': { theme: 'nature', icon: 'bug', label: '昆虫', badge: 'ぶんぶん飛ぶ' },
  'coin': { theme: 'money', icon: 'coins', label: 'お金', badge: 'まるい金属のお金' },
  'quarter': { theme: 'money', icon: 'coins', label: 'お金', badge: '25セント硬貨' },
  'paper clip': { theme: 'school', icon: 'paperclip', label: '文房具', badge: '紙を留める金具' },
  'plant(s)': { theme: 'nature', icon: 'leaf', label: '生物', badge: '根をはって育つ' },
  'creature(s)': { theme: 'nature', icon: 'paw', label: '生物', badge: '生きているもの' },
  'energy': { theme: 'eco', icon: 'zap', label: '科学', badge: '動かす力' },
  'electricity': { theme: 'eco', icon: 'zap', label: '生活', badge: '照明や家電を動かす' },
  'fridge': { theme: 'home', icon: 'fridge', label: '家電', badge: '食材を冷やす' },
  'air conditioner': { theme: 'home', icon: 'wind', label: '家電', badge: '部屋の温度を調節' },
  'eco-friendly': { theme: 'eco', icon: 'recycle', label: '環境', badge: '地球にやさしい' },
  'guinea pig(s)': { theme: 'nature', icon: 'paw', label: '動物', badge: '小さなペット' },
  'sauce': { theme: 'food', icon: 'droplet', label: '調味料', badge: '料理にかける' },
  'soy sauce': { theme: 'food', icon: 'droplet', label: '調味料', badge: '和食の黒い液体' },
  'sugar': { theme: 'food', icon: 'sparkles', label: '調味料', badge: '白くて甘い粒' },
  'beef': { theme: 'food', icon: 'utensils', label: '食材', badge: 'ウシのお肉' },
  'square': { theme: 'school', icon: 'layers', label: '形', badge: '4辺が同じ長さ' },
  'building': { theme: 'home', icon: 'building', label: '場所', badge: '人や店が入る' },
  'cave': { theme: 'nature', icon: 'mountain', label: '地形', badge: '岩の中の空間' },
  'souvenir(s)': { theme: 'travel', icon: 'gift', label: '旅', badge: '旅の思い出の品' },
  'car': { theme: 'travel', icon: 'car', label: '乗り物', badge: 'タイヤが4つ' },
  'film(ing)': { theme: 'tech', icon: 'camera', label: '映像', badge: '動画をとる' },
  'plastic bag': { theme: 'eco', icon: 'bag', label: '日用品', badge: '買い物の袋' },

  // PROGRAM 7
  'halloween': { theme: 'festival', icon: 'moon', label: '行事', badge: '10月末のイベント' },
  'blossom(s)': { theme: 'nature', icon: 'flower', label: '植物', badge: '木に咲く花' },
  'ticket(s)': { theme: 'travel', icon: 'ticket', label: '入場', badge: '改札や入口で見せる' },
  'penguin': { theme: 'ocean', icon: 'bird', label: '動物', badge: '氷の上をよちよち' },
  'firework(s)': { theme: 'festival', icon: 'sparkles', label: '行事', badge: '夏の夜空にひらく' },
  'recorder': { theme: 'music', icon: 'music', label: '楽器', badge: '息をふいて奏でる' },
  'mushroom': { theme: 'nature', icon: 'trees', label: '植物・食材', badge: 'かさの形' },
  'sea otter': { theme: 'ocean', icon: 'paw', label: '海の動物', badge: '仰向けでうかぶ' },
  'shellfish': { theme: 'ocean', icon: 'shell', label: '海の幸', badge: 'からにつつまれる' },
  'hand(s)': { theme: 'body', icon: 'hand', label: 'からだ', badge: '5本の指がある' },
  'eye(s)': { theme: 'body', icon: 'eye', label: 'からだ', badge: '光や形を見る' },
  'brain': { theme: 'body', icon: 'brain', label: 'からだ', badge: '考えたり覚えたり' },
  'flying fish': { theme: 'ocean', icon: 'fish', label: '海の生き物', badge: '水面の上をすべる' },
  'seabird(s)': { theme: 'ocean', icon: 'bird', label: '鳥', badge: '海の近くを飛ぶ' },
  'sunflower': { theme: 'nature', icon: 'sun', label: '植物', badge: '太陽を向く大きな花' },
  'seed(s)': { theme: 'nature', icon: 'leaf', label: '植物', badge: '芽のもと' },
  'hamster': { theme: 'nature', icon: 'paw', label: '小動物', badge: 'ほおぶくろがある' },
  'mice': { theme: 'nature', icon: 'paw', label: '小動物', badge: 'チューチュー（複数）' },
  'grass': { theme: 'nature', icon: 'leaf', label: '自然', badge: '地面をおおう緑' },
  'daytime': { theme: 'weather', icon: 'sun', label: '時間', badge: '太陽が出ている' },
  'nighttime': { theme: 'sky', icon: 'moon', label: '時間', badge: '星が見える時間' },
  'smile': { theme: 'emotion', icon: 'smile', label: '表情', badge: 'にっこり' },
  'teeth': { theme: 'body', icon: 'smile', label: 'からだ', badge: '食べ物をかむ' },

  // PROGRAM 8
  'email(s)': { theme: 'tech', icon: 'mail', label: '連絡', badge: 'ネットの手紙' },
  'kitchen': { theme: 'home', icon: 'utensils', label: '部屋', badge: '料理を作る場所' },
  'stationery': { theme: 'school', icon: 'pen', label: '道具', badge: 'ペンやノート類' },
  'store': { theme: 'money', icon: 'store', label: '場所', badge: '品物を買う所' },
  'tourist(s)': { theme: 'travel', icon: 'camera', label: '人', badge: '旅で訪れる人' },
  'paint': { theme: 'festival', icon: 'sparkles', label: 'アート', badge: '筆でいろどる' },
  'butter': { theme: 'food', icon: 'cookie', label: '食材', badge: 'パンにぬる黄色' },
  'rice': { theme: 'food', icon: 'soup', label: '主食', badge: '白いつぶつぶ' },
  'milk': { theme: 'food', icon: 'droplet', label: '飲み物', badge: 'ウシから取れる白い' },
  'soap': { theme: 'home', icon: 'droplet', label: '日用品', badge: '泡だてて洗う' },
  'paper crane(s)': { theme: 'festival', icon: 'bird', label: '平和の象徴', badge: '紙で折った鳥' },
  'recycled': { theme: 'eco', icon: 'recycle', label: '環境', badge: '生まれ変わった' },
  'recycle': { theme: 'eco', icon: 'recycle', label: '環境', badge: 'くり返し使う' },
  'bomb': { theme: 'social', icon: 'bomb', label: '歴史', badge: '爆発する兵器' },
  'badge': { theme: 'home', icon: 'medal', label: '小物', badge: '胸やかばんにつける' },
  'wine': { theme: 'food', icon: 'wine', label: '飲み物', badge: 'ブドウが原料' },
  'passenger(s)': { theme: 'travel', icon: 'users', label: '人', badge: '乗り物に乗る人' },
  'flight': { theme: 'travel', icon: 'plane', label: '空の旅', badge: '飛行機での移動' },
  'boarding': { theme: 'travel', icon: 'ticket', label: '空港', badge: '飛行機に乗ること' },
  'flight attendant': { theme: 'travel', icon: 'plane', label: '仕事', badge: '機内で案内する人' },
  'minute(s)': { theme: 'time', icon: 'clock', label: '時間', badge: '1時間の60分の1' },
  'mineral water': { theme: 'food', icon: 'droplet', label: '飲み物', badge: 'すっきりした水' },
  'sparkling water': { theme: 'food', icon: 'sparkles', label: '飲み物', badge: 'シュワシュワ泡の水' },
  'chat': { theme: 'social', icon: 'message', label: '会話', badge: '気軽に話す' },
  'marine biologist': { theme: 'ocean', icon: 'fish', label: '仕事', badge: '海の生き物を研究' },
  'writer': { theme: 'school', icon: 'pen', label: '仕事', badge: '本や記事を書く' },
  'planet': { theme: 'space', icon: 'globe', label: '宇宙', badge: '太陽のまわりを回る' },
  'hero': { theme: 'sport', icon: 'shield', label: '人', badge: 'あこがれの存在' },
  'danger': { theme: 'emotion', icon: 'alert', label: '状態', badge: '気をつけて！' },

  // READING 1
  'gift': { theme: 'festival', icon: 'gift', label: '贈り物', badge: '大切な人へ' },
  'king': { theme: 'festival', icon: 'crown', label: '物語', badge: '国を治める人' },
  'puzzle': { theme: 'school', icon: 'puzzle', label: '思考', badge: 'ひらめきで解く' },
  'message': { theme: 'tech', icon: 'message', label: '伝達', badge: '短いことば' },
  'doll(s)': { theme: 'home', icon: 'user', label: 'おもちゃ', badge: '人の形' },
  'india': { theme: 'travel', icon: 'globe', label: '国', badge: '南アジアの国' },
  'ear': { theme: 'body', icon: 'ear', label: 'からだ', badge: '音を聞く所' },
  'mouth': { theme: 'body', icon: 'smile', label: 'からだ', badge: '食べたり話したり' },
  'mind': { theme: 'emotion', icon: 'brain', label: '心', badge: '気持ちや考え' },
  'news': { theme: 'social', icon: 'mail', label: '情報', badge: '新しいできごと' },
  'water bottle': { theme: 'sport', icon: 'droplet', label: '持ち物', badge: '水分を運ぶ' },
  'field trip': { theme: 'school', icon: 'map', label: '学校行事', badge: '外へ出て学ぶ' },
  'number': { theme: 'school', icon: 'layers', label: '記号', badge: '1, 2, 3…' },
  'secret': { theme: 'emotion', icon: 'shield', label: '話', badge: '内緒のこと' },

  // READING 2
  'friendship': { theme: 'social', icon: 'users', label: 'きずな', badge: 'ともだち同士' },
  'border(s)': { theme: 'travel', icon: 'map', label: '地理', badge: '国と国のさかい' },
  'war': { theme: 'social', icon: 'alert', label: '歴史', badge: '国同士の争い' },
  'airport': { theme: 'travel', icon: 'plane', label: '場所', badge: '飛行機が発着' },
  'typhoon': { theme: 'weather', icon: 'wind', label: '天気', badge: '大きなうずまき' },
  'coast': { theme: 'ocean', icon: 'waves', label: '地形', badge: '陸と海のさかい' },
  'fishing': { theme: 'ocean', icon: 'fish', label: '産業', badge: '魚をとること' },
  'village': { theme: 'home', icon: 'home', label: '場所', badge: '小さな集落' },
  'ship': { theme: 'ocean', icon: 'ship', label: '乗り物', badge: '海をわたる' },
  'chicken(s)': { theme: 'nature', icon: 'bird', label: '動物', badge: 'コケコッコー' },
  'earthquke': { theme: 'weather', icon: 'alert', label: '災害', badge: '地面がゆれる' },
  'flew': { theme: 'travel', icon: 'plane', label: '動作（過去）', badge: '空をすすんだ' },
  'accident': { theme: 'emotion', icon: 'alert', label: '出来事', badge: '思いがけないトラブル' },
  'worker(s)': { theme: 'social', icon: 'wrench', label: '人', badge: '現場で働く人' },

  // READING 3
  'emergency': { theme: 'emotion', icon: 'alert', label: '状況', badge: '今すぐ対応が必要' },
  'launch': { theme: 'space', icon: 'rocket', label: '宇宙', badge: '空へ打ち上げる' },
  'captain': { theme: 'travel', icon: 'crown', label: '役割', badge: 'チーム・船のトップ' },
  'spaceship': { theme: 'space', icon: 'rocket', label: '宇宙', badge: '宇宙を飛ぶ乗り物' },
  'oxygen': { theme: 'space', icon: 'wind', label: '科学', badge: '生きるための気体' },
  'explode(d)': { theme: 'space', icon: 'flame', label: '現象', badge: 'ドンッと破裂する' },
  'explosion': { theme: 'space', icon: 'flame', label: '現象', badge: '大きな爆発' },
  'moon': { theme: 'space', icon: 'moon', label: '宇宙', badge: '夜空にうかぶ天体' },
  'astronaut(s)': { theme: 'space', icon: 'star', label: '仕事', badge: '宇宙へ行く人' },
  'solution': { theme: 'school', icon: 'lightbulb', label: '思考', badge: 'こまりごとの答え' },
  'fire': { theme: 'weather', icon: 'flame', label: '現象', badge: '赤く燃える' },
  'parachute(s)': { theme: 'sky', icon: 'umbrella', label: '安全装置', badge: '空からゆっくり降りる' },
  'voice': { theme: 'music', icon: 'mic', label: '音', badge: 'のどから出す響き' },
  'teamwork': { theme: 'social', icon: 'users', label: '協力', badge: '力を合わせる' },
  'wisdom': { theme: 'school', icon: 'brain', label: '知性', badge: 'ふかい知恵' },
  'crew': { theme: 'space', icon: 'users', label: 'チーム', badge: '乗組員たち' },
  'calm': { theme: 'emotion', icon: 'smile', label: '状態', badge: 'おだやかで落ち着く' },
};

function inferFallbackScene(item: VocabItem): VisualScene {
  const m = item.meaning;
  const p = item.pos;

  // Match keywords in Japanese meaning for smart category visuals
  if (/宇宙|星|月|惑星|爆発/.test(m)) return { theme: 'space', icon: 'rocket', label: '宇宙・科学', badge: p, isExact: false };
  if (/海|魚|船|川|水|雨|泳/.test(m)) return { theme: 'ocean', icon: 'waves', label: '水・自然', badge: p, isExact: false };
  if (/風|天気|晴|温度|寒|暑|嵐|台風/.test(m)) return { theme: 'weather', icon: 'wind', label: '天気・気象', badge: p, isExact: false };
  if (/食べ|味|料理|野菜|肉|甘|辛|飲|焼/.test(m)) return { theme: 'food', icon: 'utensils', label: '食・料理', badge: p, isExact: false };
  if (/森|木|花|草|動物|鳥|虫|自然|地球/.test(m)) return { theme: 'nature', icon: 'leaf', label: '自然・生き物', badge: p, isExact: false };
  if (/音楽|歌|音|声|聞/.test(m)) return { theme: 'music', icon: 'music', label: '音・音楽', badge: p, isExact: false };
  if (/競技|試合|運動|選手|チーム|走|打|勝/.test(m)) return { theme: 'sport', icon: 'trophy', label: 'スポーツ', badge: p, isExact: false };
  if (/旅|空港|外国|国|飛行機|乗|町|村|道/.test(m)) return { theme: 'travel', icon: 'compass', label: '旅・場所', badge: p, isExact: false };
  if (/学校|学|教|勉強|書|読|試|テスト/.test(m)) return { theme: 'school', icon: 'book', label: '学校・学び', badge: p, isExact: false };
  if (/お金|売|買|払|円|ドル|店/.test(m)) return { theme: 'money', icon: 'coins', label: 'お金・店', badge: p, isExact: false };
  if (/環境|守|リサイクル|再利用|電気/.test(m)) return { theme: 'eco', icon: 'recycle', label: '環境・エコ', badge: p, isExact: false };
  if (/時|日|分|年|前|後|将来|過去|今|遅/.test(m)) return { theme: 'time', icon: 'clock', label: '時間・時期', badge: p, isExact: false };
  if (/嬉|楽|悲|怒|心配|不安|驚|好|愛|心|寂|恥/.test(m)) return { theme: 'emotion', icon: 'heart', label: '気持ち', badge: p, isExact: false };
  if (/体|頭|目|耳|口|手|足|顔|歯|健康/.test(m)) return { theme: 'body', icon: 'smile', label: 'からだ', badge: p, isExact: false };
  if (/家|部屋|台所|寝|家具|着|靴|服/.test(m)) return { theme: 'home', icon: 'home', label: 'くらし', badge: p, isExact: false };
  if (/機械|カメラ|メール|電話|情報|スマホ|光/.test(m)) return { theme: 'tech', icon: 'lightbulb', label: 'テクノロジー', badge: p, isExact: false };
  if (/人|友|家族|子|みんな|協力|社会|平和/.test(m)) return { theme: 'social', icon: 'users', label: '人・社会', badge: p, isExact: false };

  if (p.includes('句')) return { theme: 'social', icon: 'message', label: 'フレーズ', badge: 'よく使う表現', isExact: false };
  if (p.includes('動')) return { theme: 'sky', icon: 'zap', label: 'アクション', badge: '動詞', isExact: false };
  if (p.includes('形')) return { theme: 'festival', icon: 'sparkles', label: 'ようす・性質', badge: '形容詞', isExact: false };
  if (p.includes('副')) return { theme: 'time', icon: 'compass', label: 'ひょうげん', badge: '副詞', isExact: false };

  return { theme: 'sky', icon: 'star', label: 'キーワード', badge: p, isExact: false };
}

export function getVisualScene(item: VocabItem): VisualScene {
  const key = item.term.trim().toLowerCase();
  const baseKey = item.baseWord.trim().toLowerCase();
  const exact = EXACT_MAP[key] || EXACT_MAP[baseKey];
  if (exact) {
    return { ...exact, isExact: true };
  }
  return inferFallbackScene(item);
}

export function hasExactVisual(item: VocabItem): boolean {
  const key = item.term.trim().toLowerCase();
  const baseKey = item.baseWord.trim().toLowerCase();
  return Boolean(EXACT_MAP[key] || EXACT_MAP[baseKey]);
}

export const THEME_STYLES: Record<
  SceneTheme,
  { bg: string; border: string; iconColor: string; accent: string; pattern: string }
> = {
  sky: { bg: 'from-sky-50 to-indigo-50', border: 'border-sky-200/80', iconColor: 'text-sky-600', accent: '#0284C7', pattern: '#BAE6FD' },
  nature: { bg: 'from-emerald-50 to-teal-50', border: 'border-emerald-200/80', iconColor: 'text-emerald-600', accent: '#059669', pattern: '#A7F3D0' },
  food: { bg: 'from-amber-50 to-orange-50', border: 'border-amber-200/80', iconColor: 'text-orange-600', accent: '#EA580C', pattern: '#FED7AA' },
  ocean: { bg: 'from-cyan-50 to-sky-100/70', border: 'border-cyan-200/80', iconColor: 'text-cyan-700', accent: '#0E7490', pattern: '#A5F3FC' },
  space: { bg: 'from-slate-800 to-indigo-950', border: 'border-indigo-700/60', iconColor: 'text-amber-300', accent: '#818CF8', pattern: '#334155' },
  sport: { bg: 'from-blue-50 to-cyan-50', border: 'border-blue-200/80', iconColor: 'text-blue-600', accent: '#2563EB', pattern: '#BFDBFE' },
  travel: { bg: 'from-teal-50 to-sky-50', border: 'border-teal-200/80', iconColor: 'text-teal-700', accent: '#0F766E', pattern: '#99F6E4' },
  music: { bg: 'from-violet-50 to-fuchsia-50', border: 'border-violet-200/80', iconColor: 'text-violet-600', accent: '#7C3AED', pattern: '#DDD6FE' },
  home: { bg: 'from-stone-50 to-amber-50/70', border: 'border-stone-200', iconColor: 'text-stone-700', accent: '#57534E', pattern: '#E7E5E4' },
  school: { bg: 'from-indigo-50 to-sky-50', border: 'border-indigo-200/80', iconColor: 'text-indigo-600', accent: '#4F46E5', pattern: '#C7D2FE' },
  money: { bg: 'from-yellow-50 to-amber-50', border: 'border-amber-200/80', iconColor: 'text-amber-600', accent: '#D97706', pattern: '#FDE68A' },
  emotion: { bg: 'from-rose-50 to-pink-50', border: 'border-rose-200/80', iconColor: 'text-rose-600', accent: '#E11D48', pattern: '#FECDD3' },
  time: { bg: 'from-slate-50 to-blue-50', border: 'border-slate-200', iconColor: 'text-slate-700', accent: '#334155', pattern: '#CBD5E1' },
  body: { bg: 'from-rose-50 to-orange-50/60', border: 'border-rose-200/70', iconColor: 'text-rose-600', accent: '#BE123C', pattern: '#FFE4E6' },
  eco: { bg: 'from-lime-50 to-emerald-50', border: 'border-emerald-200/80', iconColor: 'text-emerald-700', accent: '#15803D', pattern: '#BBF7D0' },
  festival: { bg: 'from-amber-50 to-rose-50', border: 'border-amber-200/80', iconColor: 'text-rose-600', accent: '#DB2777', pattern: '#FDE68A' },
  tech: { bg: 'from-slate-50 to-cyan-50', border: 'border-slate-200', iconColor: 'text-sky-700', accent: '#0369A1', pattern: '#BAE6FD' },
  social: { bg: 'from-sky-50 to-rose-50/50', border: 'border-sky-200/80', iconColor: 'text-sky-700', accent: '#0284C7', pattern: '#BAE6FD' },
  weather: { bg: 'from-sky-50 to-slate-100', border: 'border-sky-200/80', iconColor: 'text-sky-600', accent: '#0284C7', pattern: '#CBD5E1' },
};
