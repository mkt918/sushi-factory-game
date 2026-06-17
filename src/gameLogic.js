import { FISH_CARDS, SUSHI_RECIPES, RICE_CARD, INDIRECT_MATERIAL_CARDS, FIXED_COSTS } from './constants.js';

/** 1人あたりの握り数（調理台レベル・倍率込み） */
export function gripsPerWorker(kitchenLevel, gripsMultiplier) {
  return Math.floor(kitchenLevel * 10 * gripsMultiplier);
}

export function calcTurn({
  totalWorkers,
  directWorkers,       // { maguro: 2, salmon: 1, ... }
  purchasedRice,
  purchasedFish,
  purchasedIndirect,
  kitchenLevel,
  gripsMultiplier,
  buyPriceDiscount,
  laneCapacity,
}) {
  const discount = 1 - buyPriceDiscount;
  const gpw = gripsPerWorker(kitchenLevel, gripsMultiplier);

  // ── 直接・間接 労働者の振り分け ──
  const effectiveRecipes = SUSHI_RECIPES.slice(0, laneCapacity);
  const sumDirectWorkers = effectiveRecipes.reduce((s, r) => s + (directWorkers[r.id] || 0), 0);
  const indirectWorkers = Math.max(0, totalWorkers - sumDirectWorkers);

  // ── 直接材料費（米 + 魚） ──
  const riceCost = purchasedRice * RICE_CARD.pricePerKg;
  let fishCost = 0;
  FISH_CARDS.forEach((f) => {
    fishCost += Math.floor(f.buyPrice * discount) * (purchasedFish[f.id] || 0);
  });
  const directMaterial = riceCost + fishCost;

  // ── 直接労務費（直接配置人数 × 単価） ──
  const directLabor = sumDirectWorkers * FIXED_COSTS.laborPerWorker;

  // ── 間接材料費（酢・わさび）→ 製造間接費へ振替 ──
  let indirectMaterialCost = 0;
  INDIRECT_MATERIAL_CARDS.forEach((c) => {
    indirectMaterialCost += Math.floor(c.buyPrice * discount) * (purchasedIndirect[c.id] || 0);
  });

  // ── 間接労務費（間接作業員 × 単価）→ 製造間接費へ振替 ──
  const indirectLaborCost = indirectWorkers * FIXED_COSTS.laborPerWorker;

  // ── 製造間接費 = 光熱費（固定）+ 間接材料費 + 間接労務費 ──
  const overhead = FIXED_COSTS.utilitiesFixed + indirectMaterialCost + indirectLaborCost;

  // ── 寿司ごとの実製造数 ──
  const riceUnits = purchasedRice * RICE_CARD.gripsPerKg;
  let riceRemaining = riceUnits;

  const actualSushi = {};
  let totalGrips = 0;

  effectiveRecipes.forEach((r) => {
    const workerGrips = (directWorkers[r.id] || 0) * gpw;
    const fishStock = purchasedFish[r.fishId] || 0;
    const actual = Math.min(workerGrips, fishStock, riceRemaining);
    actualSushi[r.id] = actual;
    riceRemaining -= actual;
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
      grips,
      workerGrips: (directWorkers[r.id] || 0) * gpw,
      workers: directWorkers[r.id] || 0,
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
    directLabor, sumDirectWorkers,
    indirectLaborCost, indirectWorkers,
    overhead, indirectMaterialCost, utilitiesFixed: FIXED_COSTS.utilitiesFixed,
    wipTotal,
    unitCost: Math.round(unitCost),
    totalGrips, riceUnits, gpw,
    salesDetail, actualSushi,
    totalWorkers,
    purchasedRice,
    purchasedFish: { ...purchasedFish },
    purchasedIndirect: { ...purchasedIndirect },
    directWorkers: { ...directWorkers },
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
