import React from 'react';
import { RICE_CARD, FISH_CARDS, INDIRECT_MATERIAL_CARDS, SUSHI_RECIPES, UPGRADE_CARDS, FIXED_COSTS } from '../constants.js';
import { isUpgradeUnlocked, gripsPerWorker } from '../gameLogic.js';

const fmt = (n) => `💰${n.toLocaleString()}`;

function Stepper({ label, value, onDec, onInc, min = 0, max, disabled, sub }) {
  return (
    <div className="worker-stepper">
      <div className="worker-stepper-label">{label}</div>
      <button className="stepper-btn" disabled={disabled || value <= min} onClick={onDec}>−</button>
      <div className="stepper-value">{value}</div>
      <button className="stepper-btn" disabled={disabled || (max !== undefined && value >= max)} onClick={onInc}>＋</button>
      {sub && <div className="stepper-max">{sub}</div>}
    </div>
  );
}

function SmallStepper({ value, onDec, onInc, disabled, maxed }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3, justifyContent: 'center', marginTop: 4 }}>
      <button className="stepper-btn" style={{ width: 22, height: 22, fontSize: '0.8rem' }}
        disabled={disabled || value <= 0} onClick={onDec}>−</button>
      <span style={{ fontWeight: 800, fontFamily: 'monospace', color: value > 0 ? '#0984e3' : '#ccc', minWidth: 22, textAlign: 'center' }}>
        {value}
      </span>
      <button className="stepper-btn" style={{ width: 22, height: 22, fontSize: '0.8rem' }}
        disabled={disabled || maxed} onClick={onInc}>＋</button>
    </div>
  );
}

function SushiCard({ recipe, fishCard, workers, gpw, fishStock, onDec, onInc, disabled, remainingWorkers }) {
  const workerGrips = workers * gpw;
  const actualGrips = Math.min(workerGrips, fishStock);
  const noFish = fishStock === 0;
  const canAdd = !disabled && remainingWorkers > 0 && !noFish;

  return (
    <div className={`card${workers > 0 ? ' selected' : ''}${(noFish || disabled) ? ' disabled' : ''}`}
      style={{ minWidth: 108, maxWidth: 120 }}>
      <div className="card-emoji">{recipe.emoji}</div>
      <div className="card-name">{recipe.name}</div>
      <div className="card-detail" style={{ fontSize: '0.62rem', color: '#888' }}>
        🌾×1kg + {fishCard.emoji}×1枚
      </div>
      <div className="card-price">
        <div className="sell">売 {fmt(recipe.sellPrice)}</div>
      </div>

      {/* 調理人配置 */}
      <div style={{ marginTop: 5, background: '#eef3ff', borderRadius: 5, padding: '4px 4px 2px' }}>
        <div style={{ fontSize: '0.6rem', color: '#0984e3', fontWeight: 700, textAlign: 'center' }}>
          👷 直接労務
        </div>
        <SmallStepper
          value={workers}
          onDec={onDec}
          onInc={onInc}
          disabled={disabled}
          maxed={!canAdd}
        />
        <div style={{ fontSize: '0.6rem', color: '#0984e3', textAlign: 'center', marginTop: 1 }}>
          {workers}人 → {workerGrips}貫能力
        </div>
      </div>

      {/* 実製造数 */}
      <div style={{ marginTop: 3, fontSize: '0.65rem', textAlign: 'center' }}>
        {noFish
          ? <span style={{ color: '#e17055' }}>🐟 魚なし</span>
          : <span style={{ color: workers > 0 ? '#27ae60' : '#ccc', fontWeight: workers > 0 ? 700 : 400 }}>
              実 {actualGrips} 貫
            </span>
        }
        {!noFish && workers > 0 && actualGrips < workerGrips && (
          <span style={{ color: '#e17055', fontSize: '0.58rem' }}> 魚{fishStock}枚で制限</span>
        )}
      </div>
    </div>
  );
}

function UpgradeCard({ card, unlocked, alreadyApplied, canAfford, onSelect, selected }) {
  const disabled = !unlocked || alreadyApplied || !canAfford;
  return (
    <div className={`card upgrade${unlocked ? ' unlocked' : ''}${selected ? ' selected' : ''}${disabled ? ' disabled' : ''}`}
      onClick={() => !disabled && onSelect(card.id)}>
      <div className="unlock-badge">{alreadyApplied ? '適用済' : unlocked ? '解放済' : 'ロック'}</div>
      <div className="card-emoji">{card.emoji}</div>
      <div className="card-name">{card.name}</div>
      <div className="card-detail">{card.effect}</div>
      <div className="card-cost">{fmt(card.cost)}</div>
      {selected && <div style={{ marginTop: 4, fontSize: '0.6rem', color: '#6c5ce7', fontWeight: 700 }}>✓ 選択中</div>}
    </div>
  );
}

export default function HandCards({
  purchasedRice, onRiceChange,
  purchasedFish, onFishChange,
  purchasedIndirect, onIndirectChange,
  totalWorkers, onTotalWorkersChange,
  directWorkers, onDirectWorkerChange,
  workerLimit, kitchenLevel, gripsMultiplier,
  selectedUpgrade, onUpgradeSelect,
  cash, turn, cumulativeProfit, appliedUpgrades,
  buyPriceDiscount,
  disabled,
}) {
  const discount = 1 - buyPriceDiscount;
  const gpw = gripsPerWorker(kitchenLevel, gripsMultiplier);
  const riceUnits = purchasedRice * RICE_CARD.gripsPerKg;

  const sumDirect = SUSHI_RECIPES.reduce((s, r) => s + (directWorkers[r.id] || 0), 0);
  const indirectWorkers = Math.max(0, totalWorkers - sumDirect);
  const remainingWorkers = totalWorkers - sumDirect;

  // コスト小計
  const riceCost = purchasedRice * RICE_CARD.pricePerKg;
  let fishCostTotal = 0;
  FISH_CARDS.forEach((f) => { fishCostTotal += Math.floor(f.buyPrice * discount) * (purchasedFish[f.id] || 0); });
  let indirectMatCost = 0;
  INDIRECT_MATERIAL_CARDS.forEach((c) => { indirectMatCost += Math.floor(c.buyPrice * discount) * (purchasedIndirect[c.id] || 0); });

  const directLaborCost = sumDirect * FIXED_COSTS.laborPerWorker;
  const indirectLaborCost = indirectWorkers * FIXED_COSTS.laborPerWorker;

  // 全寿司の実製造数合計
  const totalGrips = SUSHI_RECIPES.reduce((s, r) => {
    const w = directWorkers[r.id] || 0;
    return s + Math.min(w * gpw, purchasedFish[r.fishId] || 0);
  }, 0);

  return (
    <div className="section-card">
      <div className="section-title">③ 手札エリア</div>
      <div className="hand-area">

        {/* ── 仕入れゾーン ── */}
        <div style={{ background: '#f8f4e8', borderRadius: 8, padding: '10px 12px' }}>
          <div className="hand-group-label" style={{ color: '#b8860b', marginBottom: 6 }}>
            📦 仕入れ（素材を購入して材料在庫へ）
          </div>

          <div style={{ fontSize: '0.68rem', background: '#27ae60', color: '#fff', padding: '2px 7px', borderRadius: 4, display: 'inline-block', marginBottom: 5 }}>
            直接材料費（米・魚）
          </div>
          <div className="hand-group" style={{ marginBottom: 8 }}>
            <Stepper
              label="🌾 米 (kg)"
              value={purchasedRice}
              onDec={() => onRiceChange(purchasedRice - 1)}
              onInc={() => onRiceChange(purchasedRice + 1)}
              max={RICE_CARD.maxKgPerTurn}
              disabled={disabled}
              sub={`${fmt(RICE_CARD.pricePerKg)}/kg → ${riceUnits}貫分 / 計 ${fmt(riceCost)}`}
            />
          </div>

          <div className="hand-group" style={{ marginBottom: 8 }}>
            {FISH_CARDS.map((f) => {
              const unitPrice = Math.floor(f.buyPrice * discount);
              const qty = purchasedFish[f.id] || 0;
              return (
                <div key={f.id} className="card" style={{ minWidth: 82, maxWidth: 95 }}>
                  <div className="card-emoji">{f.emoji}</div>
                  <div className="card-name">{f.name}</div>
                  <div className="card-price"><div className="buy">{fmt(unitPrice)}/枚</div></div>
                  <SmallStepper value={qty} onDec={() => onFishChange(f.id, qty - 1)}
                    onInc={() => onFishChange(f.id, qty + 1)} disabled={disabled} />
                  <div style={{ fontSize: '0.6rem', color: '#aaa', marginTop: 2 }}>{fmt(unitPrice * qty)}</div>
                </div>
              );
            })}
          </div>

          <div style={{ fontSize: '0.68rem', background: '#e17055', color: '#fff', padding: '2px 7px', borderRadius: 4, display: 'inline-block', marginBottom: 5 }}>
            間接材料費 → 製造間接費へ振替
          </div>
          <div className="hand-group" style={{ marginBottom: 6 }}>
            {INDIRECT_MATERIAL_CARDS.map((c) => {
              const unitPrice = Math.floor(c.buyPrice * discount);
              const qty = purchasedIndirect[c.id] || 0;
              return (
                <div key={c.id} className="card" style={{ minWidth: 82, maxWidth: 98, borderColor: '#e17055' }}>
                  <div className="card-emoji">{c.emoji}</div>
                  <div className="card-name">{c.name}</div>
                  <div style={{ fontSize: '0.58rem', color: '#e17055', fontWeight: 700 }}>製造間接費</div>
                  <div className="card-price"><div className="buy">{fmt(unitPrice)}/{c.unit}</div></div>
                  <SmallStepper value={qty} onDec={() => onIndirectChange(c.id, qty - 1)}
                    onInc={() => onIndirectChange(c.id, qty + 1)} disabled={disabled} />
                  <div style={{ fontSize: '0.6rem', color: '#aaa', marginTop: 2 }}>{fmt(unitPrice * qty)}</div>
                </div>
              );
            })}
          </div>

          <div style={{ fontSize: '0.7rem', color: '#666', fontFamily: 'monospace', borderTop: '1px solid #e8d9b0', paddingTop: 6 }}>
            直接材料費：<strong>{fmt(riceCost + fishCostTotal)}</strong>
            　間接材料費（振替）：<strong style={{ color: '#e17055' }}>{fmt(indirectMatCost)}</strong>
          </div>
        </div>

        {/* ── 調理人ゾーン（製造計画の上）── */}
        <div style={{ background: '#eef3ff', borderRadius: 8, padding: '10px 12px' }}>
          <div className="hand-group-label" style={{ color: '#0984e3', marginBottom: 6 }}>
            👷 調理人の配置（{fmt(FIXED_COSTS.laborPerWorker)}/人） — 先に総数を決めて各ラインに分配
          </div>
          <Stepper
            label="雇用人数合計"
            value={totalWorkers}
            onDec={() => onTotalWorkersChange(totalWorkers - 1)}
            onInc={() => onTotalWorkersChange(totalWorkers + 1)}
            max={workerLimit}
            disabled={disabled}
            sub={`上限 ${workerLimit}人 / 1人あたり ${gpw}貫/ターン`}
          />

          {/* 直接／間接の内訳 */}
          <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <div style={{ background: '#dfe6ff', borderRadius: 6, padding: '6px 8px', fontSize: '0.72rem' }}>
              <div style={{ fontWeight: 700, color: '#0984e3' }}>直接労務費</div>
              <div>寿司製造：<strong>{sumDirect}人</strong></div>
              <div style={{ fontFamily: 'monospace', color: '#0984e3' }}>{fmt(directLaborCost)}</div>
              <div style={{ fontSize: '0.62rem', color: '#888' }}>→ 仕掛品（直接）</div>
            </div>
            <div style={{
              background: remainingWorkers < 0 ? '#fde' : indirectWorkers > 0 ? '#ffe8e0' : '#f5f5f5',
              borderRadius: 6, padding: '6px 8px', fontSize: '0.72rem',
              border: remainingWorkers < 0 ? '2px solid #e17055' : 'none',
            }}>
              <div style={{ fontWeight: 700, color: '#e17055' }}>間接労務費 → 製造間接費</div>
              <div>間接作業：<strong>{indirectWorkers}人</strong>
                {remainingWorkers < 0 && <span style={{ color: '#e17055' }}> ⚠ 超過</span>}
              </div>
              <div style={{ fontFamily: 'monospace', color: '#e17055' }}>{fmt(indirectLaborCost)}</div>
              <div style={{ fontSize: '0.62rem', color: '#888' }}>→ 製造間接費に振替</div>
            </div>
          </div>
        </div>

        {/* ── 製造計画（寿司ラインごとに調理人を配置）── */}
        <div style={{ background: '#f0f8f0', borderRadius: 8, padding: '10px 12px' }}>
          <div className="hand-group-label" style={{ color: '#27ae60', marginBottom: 6 }}>
            🍣 製造計画 — 各ラインに調理人を配置（残り <strong style={{ color: remainingWorkers < 0 ? '#e17055' : '#0984e3' }}>{remainingWorkers}</strong> 人）
            <span style={{ float: 'right', fontFamily: 'monospace', color: '#888' }}>
              🌾 米 {riceUnits}貫分　予想製造 {totalGrips}貫
            </span>
          </div>
          <div className="hand-group">
            {SUSHI_RECIPES.map((recipe) => {
              const fishCard = FISH_CARDS.find((f) => f.id === recipe.fishId);
              const workers = directWorkers[recipe.id] || 0;
              const fishStock = purchasedFish[recipe.fishId] || 0;
              return (
                <SushiCard
                  key={recipe.id}
                  recipe={recipe}
                  fishCard={fishCard}
                  workers={workers}
                  gpw={gpw}
                  fishStock={fishStock}
                  remainingWorkers={remainingWorkers}
                  onDec={() => onDirectWorkerChange(recipe.id, workers - 1)}
                  onInc={() => onDirectWorkerChange(recipe.id, workers + 1)}
                  disabled={disabled}
                />
              );
            })}
          </div>
          {riceUnits === 0 && !disabled && (
            <div style={{ fontSize: '0.75rem', color: '#e17055', marginTop: 4 }}>⚠ 米を仕入れてください</div>
          )}
        </div>

        {/* ── upgradeカード ── */}
        <div className="hand-group">
          <div className="hand-group-label">⬆️ 設備投資（今ターン1枚まで）</div>
          {UPGRADE_CARDS.map((card) => (
            <UpgradeCard
              key={card.id}
              card={card}
              unlocked={isUpgradeUnlocked(card, { turn, cumulativeProfit })}
              alreadyApplied={appliedUpgrades.includes(card.id)}
              canAfford={cash >= card.cost}
              selected={selectedUpgrade === card.id}
              onSelect={onUpgradeSelect}
              disabled={disabled}
            />
          ))}
        </div>

      </div>
    </div>
  );
}
