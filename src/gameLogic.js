import { FISH_CARDS, SUSHI_RECIPES, RICE_CARD, INDIRECT_MATERIAL_CARDS, FIXED_COSTS } from './constants.js';

export function calcGrips(workers, kitchenLevel, gripsMultiplier) {
  return Math.floor(workers * kitchenLevel * 10 * gripsMultiplier);
}

export function calcTurn({
  placedWorkers,
  purchasedRice,
  purchasedFish,
  purchasedIndirect,
  plannedSushi,
  kitchenLevel,
  gripsMultiplier,
  buyPriceDiscount,
  laneCapacity,
}) {
  const discount = 1 - buyPriceDiscount;

  // ── 直接材料費（米 + 魚のみ）──
  const riceCost = purchasedRice * RICE_CARD.pricePerKg;
  let fishCost = 0;
  FISH_CARDS.forEach((f) => {
    fishCost += Math.floor(f.buyPrice * discount) * (purchasedFish[f.id] || 0);
  });
  const directMaterial = riceCost + fishCost;

  // ── 間接材料費（酢・わさび）→ 製造間接費に振り替え ──
  let indirectMaterialCost = 0;
  INDIRECT_MATERIAL_CARDS.forEach((c) => {
    indirectMaterialCost += Math.floor(c.buyPrice * discount) * (purchasedIndirect[c.id] || 0);
  });

  // ── 直接労務費 ──
  const directLabor = placedWorkers * FIXED_COSTS.laborPerWorker;

  // ── 製造間接費 = 光熱費（固定）+ 間接材料費（酢・わさび） ──
  const overhead = FIXED_COSTS.utilitiesFixed + indirectMaterialCost;

  // ── 生産上限 ──
  const workerCapacity = calcGrips(placedWorkers, kitchenLevel, gripsMultiplier);
  const riceUnits = purchasedRice * RICE_CARD.gripsPerKg;

  // ── 実製造数（計画 × 制約スケール）──
  const effectiveRecipes = SUSHI_RECIPES.slice(0, laneCapacity);
  let totalPlanned = 0;
  effectiveRecipes.forEach((r) => { totalPlanned += plannedSushi[r.id] || 0; });

  const capacityRatio = totalPlanned > 0
    ? Math.min(1, workerCapacity / totalPlanned, riceUnits / totalPlanned)
    : 0;

  const actualSushi = {};
  let totalGrips = 0;
  effectiveRecipes.forEach((r) => {
    const planned = plannedSushi[r.id] || 0;
    const fishStock = purchasedFish[r.fishId] || 0;
    const actual = Math.min(Math.floor(planned * capacityRatio), fishStock, planned);
    actualSushi[r.id] = actual;
    totalGrips += actual;
  });

  // ── 仕掛品合計 ──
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
      id: r.id, name: r.name, emoji: r.emoji,
      grips, planned: plannedSushi[r.id] || 0,
      unitCost: Math.round(unitCost),
      sellPrice: r.sellPrice, revenue,
    });
  });

  const cogs = Math.round(unitCost * totalGrips);
  const grossProfit = sales - cogs;
  const sgaExpense = FIXED_COSTS.rent;
  const operatingProfit = grossProfit - sgaExpense;

  const pl = {
    sales, cogs, grossProfit, sgaExpense, operatingProfit,
    directMaterial, riceCost, fishCost,
    directLabor,
    overhead, indirectMaterialCost, utilitiesFixed: FIXED_COSTS.utilitiesFixed,
    wipTotal,
    unitCost: Math.round(unitCost),
    totalGrips, workerCapacity, riceUnits,
    salesDetail, actualSushi,
    purchasedRice,
    purchasedFish: { ...purchasedFish },
    purchasedIndirect: { ...purchasedIndirect },
  };

  const steps = [
    {
      label: '素材仕入れ（直接材料費確定）',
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
    pl, steps,
  };
}

export function isUpgradeUnlocked(card, { turn, cumulativeProfit }) {
  const { type, amount, turn: reqTurn } = card.unlockCondition;
  if (type === 'always') return true;
  if (type === 'turn') return turn >= reqTurn;
  if (type === 'cumulativeProfit') return cumulativeProfit >= amount;
  return false;
}
