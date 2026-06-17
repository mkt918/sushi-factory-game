// ネタカード（5種類・固定）
export const NETA_CARDS = [
  { id: 'maguro',   name: 'マグロ',   emoji: '🐟', buyPrice: 150, sellPrice: 300, plateColor: 'red',    plateLabel: '赤皿' },
  { id: 'salmon',   name: 'サーモン', emoji: '🍊', buyPrice: 120, sellPrice: 240, plateColor: 'red',    plateLabel: '赤皿' },
  { id: 'ebi',      name: 'エビ',     emoji: '🦐', buyPrice: 80,  sellPrice: 180, plateColor: 'yellow', plateLabel: '黄皿' },
  { id: 'tamago',   name: '玉子',     emoji: '🥚', buyPrice: 30,  sellPrice: 120, plateColor: 'yellow', plateLabel: '黄皿' },
  { id: 'kyuri',    name: 'きゅうり', emoji: '🥒', buyPrice: 20,  sellPrice: 100, plateColor: 'green',  plateLabel: '緑皿' },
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
    apply: (state) => ({
      ...state,
      kitchenLevel: 2,
      workerLimit: state.workerLimit + 2,
      gripsMultiplier: 1.5,
    }),
  },
  {
    id: 'kitchen_lv3',
    name: '調理台Lv3',
    emoji: '🍣',
    effect: 'ワーカー上限+2、握り数2倍',
    cost: 100000,
    unlockCondition: { type: 'cumulativeProfit', amount: 100000 },
    apply: (state) => ({
      ...state,
      kitchenLevel: 3,
      workerLimit: state.workerLimit + 2,
      gripsMultiplier: 2.0,
    }),
  },
  {
    id: 'lane_expand',
    name: 'レーン拡張',
    emoji: '🔄',
    effect: '同時に流せるネタ種類+2',
    cost: 30000,
    unlockCondition: { type: 'turn', turn: 2 },
    apply: (state) => ({
      ...state,
      laneCapacity: state.laneCapacity + 2,
    }),
  },
  {
    id: 'fridge_upgrade',
    name: '冷蔵庫強化',
    emoji: '❄️',
    effect: 'ネタ仕入れ単価-10%',
    cost: 40000,
    unlockCondition: { type: 'cumulativeProfit', amount: 50000 },
    apply: (state) => ({
      ...state,
      buyPriceDiscount: 0.1,
    }),
  },
];

// 米カード（1袋あたりの仕様）
export const RICE_CARD = {
  id: 'rice',
  name: '米',
  emoji: '🌾',
  pricePerBag: 100,   // 1袋 = 金100
  gripsPerBag: 10,    // 1袋で10貫分のシャリになる
  maxBagsPerTurn: 20,
};

// 固定費
export const FIXED_COSTS = {
  laborPerWorker: 5000,   // 直接労務費（1人あたり）
  utilities: 10000,       // 製造間接費（光熱費）
  rent: 20000,            // 販管費（家賃）
};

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

  // 今ターンの配置
  placedWorkers: 0,
  riceBags: 0,           // 今ターン仕入れる米の袋数
  selectedNeta: [],      // NETA_CARDS の id 配列
  selectedUpgrade: null,

  // 財務フロー
  materialInventory: { amount: 0, count: 0 },
  wip: { amount: 0, count: 0 },              // 仕掛品
  productInventory: { amount: 0, count: 0 }, // 製品在庫
  cogsAmount: 0,                             // 売上原価

  // 当期実績
  currentPL: null,

  // 履歴
  plHistory: [],

  // フェーズ管理
  phase: 'setup', // 'setup' | 'production' | 'closing'
};
