// 米カード（kg単位）
export const RICE_CARD = {
  id: 'rice',
  name: '米',
  emoji: '🌾',
  unit: 'kg',
  pricePerKg: 1000,
  gripsPerKg: 10,     // 1kgで10貫分のシャリ
  maxKgPerTurn: 20,
};

// 魚カード（直接材料費）
export const FISH_CARDS = [
  { id: 'maguro',  name: 'マグロ',   emoji: '🐟', buyPrice: 1500 },
  { id: 'salmon',  name: 'サーモン', emoji: '🍊', buyPrice: 1200 },
  { id: 'ebi',     name: 'エビ',     emoji: '🦐', buyPrice: 800  },
  { id: 'tamago',  name: '玉子',     emoji: '🥚', buyPrice: 300  },
  { id: 'kyuri',   name: 'きゅうり', emoji: '🥒', buyPrice: 200  },
];

// 間接材料カード（購入後 → 製造間接費に振り替え）
export const INDIRECT_MATERIAL_CARDS = [
  { id: 'su',     name: '酢',     emoji: '🍶', buyPrice: 2000, unit: '本', maxPerTurn: 10,
    desc: 'シャリに混ぜる合わせ酢。製造間接費に振り替え' },
  { id: 'wasabi', name: 'わさび', emoji: '🌿', buyPrice: 1000, unit: '個', maxPerTurn: 10,
    desc: '薬味。製造間接費に振り替え' },
];

// 寿司レシピカード（魚1枚 + 米1kg相当 = 寿司1貫）
export const SUSHI_RECIPES = [
  { id: 'maguro',  name: 'マグロ寿司',   emoji: '🍣', fishId: 'maguro',  sellPrice: 3000, plateColor: 'red'    },
  { id: 'salmon',  name: 'サーモン寿司', emoji: '🍊', fishId: 'salmon',  sellPrice: 2400, plateColor: 'red'    },
  { id: 'ebi',     name: 'エビ寿司',     emoji: '🦐', fishId: 'ebi',     sellPrice: 1800, plateColor: 'yellow' },
  { id: 'tamago',  name: '玉子寿司',     emoji: '🥚', fishId: 'tamago',  sellPrice: 1200, plateColor: 'yellow' },
  { id: 'kyuri',   name: 'きゅうり巻き', emoji: '🥒', fishId: 'kyuri',   sellPrice: 1000, plateColor: 'green'  },
];

// upgradeカード
export const UPGRADE_CARDS = [
  {
    id: 'kitchen_lv2',
    name: '調理台Lv2',
    emoji: '🍱',
    effect: 'ワーカー上限+2、握り数1.5倍',
    cost: 500000,
    unlockCondition: { type: 'always' },
    apply: (state) => ({ ...state, kitchenLevel: 2, workerLimit: state.workerLimit + 2, gripsMultiplier: 1.5 }),
  },
  {
    id: 'kitchen_lv3',
    name: '調理台Lv3',
    emoji: '🍣',
    effect: 'ワーカー上限+2、握り数2倍',
    cost: 1000000,
    unlockCondition: { type: 'cumulativeProfit', amount: 1000000 },
    apply: (state) => ({ ...state, kitchenLevel: 3, workerLimit: state.workerLimit + 2, gripsMultiplier: 2.0 }),
  },
  {
    id: 'lane_expand',
    name: 'レーン拡張',
    emoji: '🔄',
    effect: '同時に流せる種類+2',
    cost: 300000,
    unlockCondition: { type: 'turn', turn: 2 },
    apply: (state) => ({ ...state, laneCapacity: state.laneCapacity + 2 }),
  },
  {
    id: 'fridge_upgrade',
    name: '冷蔵庫強化',
    emoji: '❄️',
    effect: '仕入れ単価-10%',
    cost: 400000,
    unlockCondition: { type: 'cumulativeProfit', amount: 500000 },
    apply: (state) => ({ ...state, buyPriceDiscount: 0.1 }),
  },
];

// 固定費
export const FIXED_COSTS = {
  laborPerWorker: 50000,   // 直接労務費（1人あたり）
  utilitiesFixed: 100000,  // 製造間接費：光熱費（固定）
  rent: 200000,            // 販管費：家賃
};

const emptyFish = () => Object.fromEntries(FISH_CARDS.map((f) => [f.id, 0]));
const emptyIndirect = () => Object.fromEntries(INDIRECT_MATERIAL_CARDS.map((c) => [c.id, 0]));
// 寿司ラインごとの直接配置人数
const emptyDirectWorkers = () => Object.fromEntries(SUSHI_RECIPES.map((r) => [r.id, 0]));

export const INITIAL_STATE = {
  turn: 1,
  maxTurns: 10,
  cash: 2000000,
  cumulativeProfit: 0,
  kitchenLevel: 1,
  workerLimit: 3,
  laneCapacity: 3,
  gripsMultiplier: 1.0,
  buyPriceDiscount: 0,
  appliedUpgrades: [],

  // 仕入れ
  purchasedRice: 0,
  purchasedFish: emptyFish(),
  purchasedIndirect: emptyIndirect(),

  // 調理人
  totalWorkers: 0,          // 雇用合計
  directWorkers: emptyDirectWorkers(), // 寿司ラインごとの直接配置数

  selectedUpgrade: null,

  materialInventory: { amount: 0, count: 0 },
  wip: { amount: 0, count: 0 },
  productInventory: { amount: 0, count: 0 },
  cogsAmount: 0,

  currentPL: null,
  plHistory: [],
  phase: 'setup',
};

export { emptyFish, emptyIndirect, emptyDirectWorkers };
