import React from 'react';
import { RICE_CARD, FISH_CARDS, INDIRECT_MATERIAL_CARDS, SUSHI_RECIPES, UPGRADE_CARDS } from '../constants.js';
import { isUpgradeUnlocked } from '../gameLogic.js';

const fmt = (n) => `💰${n.toLocaleString()}`;

function Stepper({ label, value, onDec, onInc, min = 0, max, disabled, sub, subColor }) {
  return (
    <div className="worker-stepper">
      <div className="worker-stepper-label">{label}</div>
      <button className="stepper-btn" disabled={disabled || value <= min} onClick={onDec}>−</button>
      <div className="stepper-value">{value}</div>
      <button className="stepper-btn" disabled={disabled || (max !== undefined && value >= max)} onClick={onInc}>＋</button>
      {sub && <div className="stepper-max" style={subColor ? { color: subColor } : {}}>{sub}</div>}
    </div>
  );
}

function SmallStepper({ value, onDec, onInc, disabled, maxed }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3, justifyContent: 'center', marginTop: 4 }}>
      <button className="stepper-btn" style={{ width: 22, height: 22, fontSize: '0.8rem' }}
        disabled={disabled || value <= 0} onClick={onDec}>−</button>
      <span style={{ fontWeight: 800, fontFamily: 'monospace', color: value > 0 ? '#c0392b' : '#ccc', minWidth: 22, textAlign: 'center' }}>
        {value}
      </span>
      <button className="stepper-btn" style={{ width: 22, height: 22, fontSize: '0.8rem' }}
        disabled={disabled || maxed} onClick={onInc}>＋</button>
    </div>
  );
}

function SushiCard({ recipe, fishCard, count, maxCount, onDec, onInc, disabled }) {
  const noFish = maxCount === 0 && count === 0;
  return (
    <div className={`card${count > 0 ? ' selected' : ''}${(noFish || disabled) ? ' disabled' : ''}`}
      style={{ minWidth: 100, maxWidth: 115 }}>
      <div className="card-emoji">{recipe.emoji}</div>
      <div className="card-name">{recipe.name}</div>
      <div className="card-detail" style={{ fontSize: '0.62rem', color: '#888', marginBottom: 3 }}>
        🌾×1kg + {fishCard.emoji}×1枚
      </div>
      <div className="card-price">
        <div className="sell">売 {fmt(recipe.sellPrice)}</div>
      </div>
      <SmallStepper value={count} onDec={onDec} onInc={onInc}
        disabled={disabled} maxed={count >= maxCount} />
      <div style={{ fontSize: '0.6rem', color: '#aaa', marginTop: 2 }}>最大 {maxCount} 貫</div>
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
  plannedSushi, onSushiChange,
  workerCapacity,
  placedWorkers, workerLimit, onWorkerChange,
  selectedUpgrade, onUpgradeSelect,
  cash, turn, cumulativeProfit, appliedUpgrades,
  buyPriceDiscount,
  disabled,
}) {
  const discount = 1 - buyPriceDiscount;
  const riceUnits = purchasedRice * RICE_CARD.gripsPerKg;
  const totalPlanned = SUSHI_RECIPES.reduce((s, r) => s + (plannedSushi[r.id] || 0), 0);

  function maxForSushi(recipe) {
    const fishOwned = purchasedFish[recipe.fishId] || 0;
    const riceLeft = riceUnits - totalPlanned + (plannedSushi[recipe.id] || 0);
    const workerLeft = workerCapacity - totalPlanned + (plannedSushi[recipe.id] || 0);
    return Math.max(0, Math.min(fishOwned, riceLeft, workerLeft));
  }

  // コスト小計
  const riceCost = purchasedRice * RICE_CARD.pricePerKg;
  let fishCostTotal = 0;
  FISH_CARDS.forEach((f) => { fishCostTotal += Math.floor(f.buyPrice * discount) * (purchasedFish[f.id] || 0); });
  let indirectCostTotal = 0;
  INDIRECT_MATERIAL_CARDS.forEach((c) => { indirectCostTotal += Math.floor(c.buyPrice * discount) * (purchasedIndirect[c.id] || 0); });

  return (
    <div className="section-card">
      <div className="section-title">③ 手札エリア</div>
      <div className="hand-area">

        {/* ── 仕入れゾーン ── */}
        <div style={{ background: '#f8f4e8', borderRadius: 8, padding: '10px 12px' }}>
          <div className="hand-group-label" style={{ color: '#b8860b', marginBottom: 6 }}>
            📦 仕入れ（素材を購入して材料在庫へ）
          </div>

          {/* 米 */}
          <div className="hand-group" style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.7rem', background: '#27ae60', color: '#fff', padding: '2px 6px', borderRadius: 4 }}>直接材料費</span>
            </div>
            <Stepper
              label={`🌾 米 (kg)`}
              value={purchasedRice}
              onDec={() => onRiceChange(purchasedRice - 1)}
              onInc={() => onRiceChange(purchasedRice + 1)}
              max={RICE_CARD.maxKgPerTurn}
              disabled={disabled}
              sub={`${fmt(RICE_CARD.pricePerKg)}/kg → ${riceUnits}貫分 / 計 ${fmt(riceCost)}`}
            />
          </div>

          {/* 魚（直接材料費） */}
          <div style={{ fontSize: '0.7rem', background: '#27ae60', color: '#fff', padding: '2px 6px', borderRadius: 4, display: 'inline-block', marginBottom: 6 }}>直接材料費</div>
          <div className="hand-group" style={{ marginBottom: 8 }}>
            {FISH_CARDS.map((f) => {
              const unitPrice = Math.floor(f.buyPrice * discount);
              const qty = purchasedFish[f.id] || 0;
              return (
                <div key={f.id} className="card" style={{ minWidth: 84, maxWidth: 96 }}>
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

          {/* 酢・わさび（間接材料費） */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <span style={{ fontSize: '0.7rem', background: '#e17055', color: '#fff', padding: '2px 6px', borderRadius: 4 }}>間接材料費 → 製造間接費へ振替</span>
          </div>
          <div className="hand-group" style={{ marginBottom: 6 }}>
            {INDIRECT_MATERIAL_CARDS.map((c) => {
              const unitPrice = Math.floor(c.buyPrice * discount);
              const qty = purchasedIndirect[c.id] || 0;
              return (
                <div key={c.id} className="card" style={{ minWidth: 84, maxWidth: 100, borderColor: '#e17055' }}>
                  <div className="card-emoji">{c.emoji}</div>
                  <div className="card-name">{c.name}</div>
                  <div className="card-price"><div className="buy">{fmt(unitPrice)}/{c.unit}</div></div>
                  <div style={{ fontSize: '0.6rem', color: '#e17055', marginTop: 2 }}>製造間接費</div>
                  <SmallStepper value={qty} onDec={() => onIndirectChange(c.id, qty - 1)}
                    onInc={() => onIndirectChange(c.id, qty + 1)} disabled={disabled} max={c.maxPerTurn} />
                  <div style={{ fontSize: '0.6rem', color: '#aaa', marginTop: 2 }}>{fmt(unitPrice * qty)}</div>
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#888', fontFamily: 'monospace' }}>
            直接材料費：{fmt(riceCost)} + {fmt(fishCostTotal)} = <strong>{fmt(riceCost + fishCostTotal)}</strong>
            ／　間接材料費（振替）：<strong style={{ color: '#e17055' }}>{fmt(indirectCostTotal)}</strong>
          </div>
        </div>

        {/* ── ワーカー配置（製造計画の上）── */}
        <div style={{ background: '#eef3ff', borderRadius: 8, padding: '10px 12px' }}>
          <div className="hand-group-label" style={{ color: '#2d3436', marginBottom: 6 }}>
            👷 調理人の配置（直接労務費：{fmt(50000)}/人） ← 先に決めて製造計画に分配
          </div>
          <Stepper
            label="配置人数"
            value={placedWorkers}
            onDec={() => onWorkerChange(placedWorkers - 1)}
            onInc={() => onWorkerChange(placedWorkers + 1)}
            max={workerLimit}
            disabled={disabled}
            sub={`上限 ${workerLimit}人 ／ 生産能力 ${workerCapacity} 貫`}
          />
        </div>

        {/* ── 製造計画ゾーン ── */}
        <div style={{ background: '#f0f8f0', borderRadius: 8, padding: '10px 12px' }}>
          <div className="hand-group-label" style={{ color: '#27ae60', marginBottom: 6 }}>
            🍣 製造計画（何の寿司を何貫握るか — ワーカーの {workerCapacity} 貫を分配）
            <span style={{ float: 'right', fontFamily: 'monospace', color: '#888' }}>
              計 {totalPlanned} / {Math.min(riceUnits, workerCapacity)} 貫
            </span>
          </div>
          <div className="hand-group">
            {SUSHI_RECIPES.map((recipe) => {
              const fishCard = FISH_CARDS.find((f) => f.id === recipe.fishId);
              const count = plannedSushi[recipe.id] || 0;
              const max = maxForSushi(recipe) + count;
              return (
                <SushiCard
                  key={recipe.id}
                  recipe={recipe}
                  fishCard={fishCard}
                  count={count}
                  maxCount={max}
                  onDec={() => onSushiChange(recipe.id, count - 1)}
                  onInc={() => onSushiChange(recipe.id, count + 1)}
                  disabled={disabled || (purchasedFish[recipe.fishId] || 0) === 0}
                />
              );
            })}
          </div>
          {workerCapacity === 0 && (
            <div style={{ fontSize: '0.75rem', color: '#e17055', marginTop: 4 }}>⚠ 上の調理人を配置してください</div>
          )}
          {riceUnits === 0 && (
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
