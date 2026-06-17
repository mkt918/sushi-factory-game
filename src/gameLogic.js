import { NETA_CARDS, FIXED_COSTS, RICE_CARD } from './constants.js';

/**
 * 今ターンの握り数を計算する
 * workers × kitchenLevel × gripsMultiplier（小数点切り捨て）
 */
export function calcGrips(workers, kitchenLevel, gripsMultiplier) {
  const base = workers * kitchenLevel * 10; // 1人・Lv1で10貫
  return Math.floor(base * gripsMultiplier);
}

/**
 * ネタごとの握り数を均等配分する
 * 端数は先頭のネタに加算
 */
export function distributeGrips(totalGrips, netaIds) {
  if (netaIds.length === 0) return {};
  const perNeta = Math.floor(totalGrips / netaIds.length);
  const remainder = totalGrips % netaIds.length;
  const result = {};
  netaIds.forEach((id, i) => {
    result[id] = perNeta + (i === 0 ? remainder : 0);
  });
  return result;
}

/**
 * 1ターン分の原価計算を行う純粋関数
 * @param {object} params
 * @returns {object} { materialInventory, wip, productInventory, cogsAmount, pl, steps }
 */
export function calcTurn({
  placedWorkers,
  riceBags,
  selectedNetaIds,
  kitchenLevel,
  gripsMultiplier,
  buyPriceDiscount,
  cash,
  laneCapacity,
}) {
  // 米の仕入れ
  const riceCapacity = riceBags * RICE_CARD.gripsPerBag; // 米で握れる上限
  const riceCost = riceBags * RICE_CARD.pricePerBag;

  // レーン容量チェック＋米の上限で握り数を決定
  const effectiveNeta = selectedNetaIds.slice(0, laneCapacity);
  const rawGrips = calcGrips(placedWorkers, kitchenLevel, gripsMultiplier);
  const totalGrips = Math.min(rawGrips, riceCapacity); // 米が足りなければ上限
  const gripsMap = distributeGrips(totalGrips, effectiveNeta);

  // ネタ情報取得ヘルパー
  const getCard = (id) => NETA_CARDS.find((c) => c.id === id);

  // 直接材料費 = 米代 ＋ ネタ代
  let netaCost = 0;
  effectiveNeta.forEach((id) => {
    const card = getCard(id);
    const grips = gripsMap[id] || 0;
    const unitPrice = Math.floor(card.buyPrice * (1 - buyPriceDiscount));
    netaCost += unitPrice * grips;
  });
  const directMaterial = riceCost + netaCost;

  // 直接労務費
  const directLabor = placedWorkers * FIXED_COSTS.laborPerWorker;

  // 製造間接費
  const overhead = FIXED_COSTS.utilities;

  // 仕掛品合計
  const wipTotal = directMaterial + directLabor + overhead;

  // 製品原価（1個あたり）
  const unitCost = totalGrips > 0 ? wipTotal / totalGrips : 0;

  // 売上（各ネタ × 販売単価）
  let sales = 0;
  let salesDetail = [];
  effectiveNeta.forEach((id) => {
    const card = getCard(id);
    const grips = gripsMap[id] || 0;
    const revenue = card.sellPrice * grips;
    sales += revenue;
    salesDetail.push({ id, name: card.name, grips, unitCost: Math.round(unitCost), sellPrice: card.sellPrice, revenue });
  });

  // 売上原価
  const cogs = Math.round(unitCost * totalGrips);

  // 粗利
  const grossProfit = sales - cogs;

  // 販管費
  const sgaExpense = FIXED_COSTS.rent;

  // 営業利益
  const operatingProfit = grossProfit - sgaExpense;

  // 材料在庫（今ターンは期首0から仕入れ→全量投入なので期末0）
  const materialInventory = { amount: 0, count: 0 }; // 期末は0（全量投入）
  const wip = { amount: wipTotal, count: totalGrips };
  const productInventory = { amount: 0, count: 0 }; // 全量販売（期末在庫なし）
  const cogsAmount = cogs;

  const pl = {
    sales,
    cogs,
    grossProfit,
    sgaExpense,
    operatingProfit,
    directMaterial,
    riceCost,
    netaCost,
    directLabor,
    overhead,
    wipTotal,
    unitCost: Math.round(unitCost),
    totalGrips,
    riceCapacity,
    riceBags,
    salesDetail,
    gripsMap,
    effectiveNeta,
  };

  // ステップごとの財務フロー（アニメーション用）
  const steps = [
    {
      label: '米・ネタ仕入れ',
      materialInventory: { amount: directMaterial, count: totalGrips, riceBags, riceCost, netaCost },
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

  return { materialInventory, wip, productInventory, cogsAmount, pl, steps };
}

/**
 * upgradeカードが解放されているか判定
 */
export function isUpgradeUnlocked(card, { turn, cumulativeProfit }) {
  const { type, amount, turn: reqTurn } = card.unlockCondition;
  if (type === 'always') return true;
  if (type === 'turn') return turn >= reqTurn;
  if (type === 'cumulativeProfit') return cumulativeProfit >= amount;
  return false;
}
