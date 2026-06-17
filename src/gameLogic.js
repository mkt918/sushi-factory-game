import { FISH_CARDS, SUSHI_RECIPES, RICE_CARD, FIXED_COSTS } from './constants.js';

export function calcGrips(workers, kitchenLevel, gripsMultiplier) {
  return Math.floor(workers * kitchenLevel * 10 * gripsMultiplier);
}

/**
 * 1ターン分の原価計算（素材ベース）
 */
export function calcTurn({
  placedWorkers,
  purchasedRice,
  purchasedFish,
  plannedSushi,
  kitchenLevel,
  gripsMultiplier,
  buyPriceDiscount,
  laneCapacity,
}) {
  const discount = 1 - buyPriceDiscount;

  // ── 素材費（全購入分がコスト） ──
  const riceCost = purchasedRice * RICE_CARD.pricePerBag;
  let fishCost = 0;
  FISH_CARDS.forEach((f) => {
    fishCost += Math.floor(f.buyPrice * discount) * (purchasedFish[f.id] || 0);
  });
  const directMaterial = riceCost + fishCost;

  // ── 生産能力 ──
  const workerCapacity = calcGrips(placedWorkers, kitchenLevel, gripsMultiplier);
  const riceUnits = purchasedRice * RICE_CARD.gripsPerBag;

  // ── 寿司ごとの実製造数（計画 vs 素材 vs レーン） ──
  const effectiveRecipes = SUSHI_RECIPES.slice(0, laneCapacity);
  let totalPlanned = 0;
  effectiveRecipes.forEach((r) => { totalPlanned += plannedSushi[r.id] || 0; });

  // ワーカー＋米の上限でスケール
  const capacityRatio = totalPlanned > 0
    ? Math.min(1, workerCapacity / totalPlanned, riceUnits / totalPlanned)
    : 0;

  const actualSushi = {};
  let totalGrips = 0;
  effectiveRecipes.forEach((r) => {
    const planned = plannedSushi[r.id] || 0;
    // 魚在庫でも制限
    const fishStock = purchasedFish[r.fishId] || 0;
    const actual = Math.min(Math.floor(planned * capacityRatio), fishStock, planned);
    actualSushi[r.id] = actual;
    totalGrips += actual;
  });

  // ── 労務費・間接費 ──
  const directLabor = placedWorkers * FIXED_COSTS.laborPerWorker;
  const overhead = FIXED_COSTS.utilities;
  const wipTotal = directMaterial + directLabor + overhead;

  // ── 製品原価・売上 ──
  const unitCost = totalGrips > 0 ? wipTotal / totalGrips : 0;
  let sales = 0;
  const salesDetail = [];
  effectiveRecipes.forEach((r) => {
    const grips = actualSushi[r.id];
    const revenue = r.sellPrice * grips;
    sales += revenue;
    salesDetail.push({
      id: r.id,
      name: r.name,
      emoji: r.emoji,
      grips,
      planned: plannedSushi[r.id] || 0,
      unitCost: Math.round(unitCost),
      sellPrice: r.sellPrice,
      revenue,
    });
  });

  const cogs = Math.round(unitCost * totalGrips);
  const grossProfit = sales - cogs;
  const sgaExpense = FIXED_COSTS.rent;
  const operatingProfit = grossProfit - sgaExpense;

  const pl = {
    sales, cogs, grossProfit, sgaExpense, operatingProfit,
    directMaterial, riceCost, fishCost,
    directLabor, overhead, wipTotal,
    unitCost: Math.round(unitCost),
    totalGrips, workerCapacity, riceUnits,
    salesDetail, actualSushi,
    purchasedRice,
    purchasedFish: { ...purchasedFish },
  };

  const steps = [
    {
      label: '米・魚を仕入れ',
      materialInventory: { amount: directMaterial, count: totalGrips },
      wip: { amount: 0, count: 0 },
      productInventory: { amount: 0, count: 0 },
      cogsAmount: 0,
    },
    {
      label: '製造投入（仕掛品へ）',
      materialInventory: { amount: 0, count: 0 },
      wip: { amount: wipTotal, count: totalGrips },
      productInventory: { amount: 0, count: 0 },
      cogsAmount: 0,
    },
    {
      label: '製品完成',
      materialInventory: { amount: 0, count: 0 },
      wip: { amount: 0, count: 0 },
      productInventory: { amount: wipTotal, count: totalGrips },
      cogsAmount: 0,
    },
    {
      label: '販売・売上原価確定',
      materialInventory: { amount: 0, count: 0 },
      wip: { amount: 0, count: 0 },
      productInventory: { amount: 0, count: 0 },
      cogsAmount: cogs,
    },
  ];

  return {
    materialInventory: { amount: 0, count: 0 },
    wip: { amount: 0, count: 0 },
    productInventory: { amount: 0, count: 0 },
    cogsAmount: cogs,
    pl,
    steps,
  };
}

export function isUpgradeUnlocked(card, { turn, cumulativeProfit }) {
  const { type, amount, turn: reqTurn } = card.unlockCondition;
  if (type === 'always') return true;
  if (type === 'turn') return turn >= reqTurn;
  if (type === 'cumulativeProfit') return cumulativeProfit >= amount;
  return false;
}
