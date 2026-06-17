// 米カード
export const RICE_CARD = {
  id: 'rice',
  name: '米',
  emoji: '🌾',
  pricePerBag: 100,
  gripsPerBag: 10,
  maxBagsPerTurn: 20,
};

// 魚カード（仕入れ素材）
export const FISH_CARDS = [
  { id: 'maguro',  name: 'マグロ',   emoji: '🐟', buyPrice: 150 },
  { id: 'salmon',  name: 'サーモン', emoji: '🍊', buyPrice: 120 },
  { id: 'ebi',     name: 'エビ',     emoji: '🦐', buyPrice: 80  },
  { id: 'tamago',  name: '玉子',     emoji: '🥚', buyPrice: 30  },
  { id: 'kyuri',   name: 'きゅうり', emoji: '🥒', buyPrice: 20  },
];

// 寿司レシピカード（魚1枚 + 米1合 = 寿司1貫）
export const SUSHI_RECIPES = [
  { id: 'maguro',  name: 'マグロ寿司',   emoji: '🍣', fishId: 'maguro',  sellPrice: 300, plateColor: 'red'    },
  { id: 'salmon',  name: 'サーモン寿司', emoji: '🍊', fishId: 'salmon',  sellPrice: 240, plateColor: 'red'    },
  { id: 'ebi',     name: 'エビ寿司',     emoji: '🦐', fishId: 'ebi',     sellPrice: 180, plateColor: 'yellow' },
  { id: 'tamago',  name: '玉子寿司',     emoji: '🥚', fishId: 'tamago',  sellPrice: 120, plateColor: 'yellow' },
  { id: 'kyuri',   name: 'きゅうり巻き', emoji: '🥒', fishId: 'kyuri',   sellPrice: 100, plateColor: 'green'  },
];

// upgradeカード
export const UPGRADE_CARDS = [
  {
    id: 'kitchen_lv2',
    name: '調理台Lv2',
    emoji: '🍱',
    effect: 'ワーカー上限+2、握り数1.5倍',
    cost: 50000,
    unlockCondition: { type: 'always' },
    apply: (state) => ({ ...state, kitchenLevel: 2, workerLimit: state.workerLimit + 2, gripsMultiplier: 1.5 }),
  },
  {
    id: 'kitchen_lv3',
    name: '調理台Lv3',
    emoji: '🍣',
    effect: 'ワーカー上限+2、握り数2倍',
    cost: 100000,
    unlockCondition: { type: 'cumulativeProfit', amount: 100000 },
    apply: (state) => ({ ...state, kitchenLevel: 3, workerLimit: state.workerLimit + 2, gripsMultiplier: 2.0 }),
  },
  {
    id: 'lane_expand',
    name: 'レーン拡張',
    emoji: '🔄',
    effect: '同時に流せる種類+2',
    cost: 30000,
    unlockCondition: { type: 'turn', turn: 2 },
    apply: (state) => ({ ...state, laneCapacity: state.laneCapacity + 2 }),
  },
  {
    id: 'fridge_upgrade',
    name: '冷蔵庫強化',
    emoji: '❄️',
    effect: '仕入れ単価-10%',
    cost: 40000,
    unlockCondition: { type: 'cumulativeProfit', amount: 50000 },
    apply: (state) => ({ ...state, buyPriceDiscount: 0.1 }),
  },
];

// 固定費
export const FIXED_COSTS = {
  laborPerWorker: 5000,
  utilities: 10000,
  rent: 20000,
};

// 空の魚仕入れ数オブジェクト
const emptyFish = () => Object.fromEntries(FISH_CARDS.map((f) => [f.id, 0]));
const emptySushi = () => Object.fromEntries(SUSHI_RECIPES.map((r) => [r.id, 0]));

// 初期ゲーム状態
export const INITIAL_STATE = {
  turn: 1,
  maxTurns: 10,
  cash: 200000,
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

  // 製造計画
  plannedSushi: emptySushi(),

  // ワーカー
  placedWorkers: 0,
  selectedUpgrade: null,

  // 財務フロー表示用
  materialInventory: { amount: 0, count: 0 },
  wip: { amount: 0, count: 0 },
  productInventory: { amount: 0, count: 0 },
  cogsAmount: 0,

  currentPL: null,
  plHistory: [],
  phase: 'setup',
};

export { emptyFish, emptySushi };
