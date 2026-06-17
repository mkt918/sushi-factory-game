import React from 'react';
import { RICE_CARD, FISH_CARDS, SUSHI_RECIPES, UPGRADE_CARDS } from '../constants.js';
import { isUpgradeUnlocked } from '../gameLogic.js';

function Stepper({ label, value, onDec, onInc, min = 0, max, disabled, sub }) {
  return (
    <div className="worker-stepper">
      <div className="worker-stepper-label">{label}</div>
      <button className="stepper-btn" disabled={disabled || value <= min} onClick={onDec}>−</button>
      <div className="stepper-value">{value}</div>
      <button className="stepper-btn" disabled={disabled || value >= max} onClick={onInc}>＋</button>
      {sub && <div className="stepper-max">{sub}</div>}
    </div>
  );
}

function SushiCard({ recipe, fishCard, count, maxCount, onDec, onInc, disabled }) {
  const canMake = maxCount > 0;
  const colorMap = { red: '#e74c3c', yellow: '#f1c40f', green: '#27ae60' };
  return (
    <div
      className={`card${count > 0 ? ' selected' : ''}${!canMake || disabled ? ' disabled' : ''}`}
      style={{ minWidth: 100, maxWidth: 115 }}
    >
      <div className="card-emoji">{recipe.emoji}</div>
      <div className="card-name">{recipe.name}</div>
      <div className="card-detail" style={{ fontSize: '0.62rem', color: '#888', marginBottom: 3 }}>
        🌾×1 + {fishCard.emoji}×1
      </div>
      <div className="card-price">
        <div className="sell">売 💰{recipe.sellPrice}</div>
      </div>
      <div style={{ marginTop: 5, display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}>
        <button
          className="stepper-btn"
          style={{ width: 22, height: 22, fontSize: '0.8rem' }}
          disabled={disabled || count <= 0}
          onClick={onDec}
        >−</button>
        <span style={{ fontWeight: 800, fontFamily: 'monospace', color: count > 0 ? '#c0392b' : '#ccc', minWidth: 20, textAlign: 'center' }}>
          {count}
        </span>
        <button
          className="stepper-btn"
          style={{ width: 22, height: 22, fontSize: '0.8rem' }}
          disabled={disabled || count >= maxCount}
          onClick={onInc}
        >＋</button>
      </div>
      <div style={{ fontSize: '0.6rem', color: '#aaa', marginTop: 2 }}>
        最大 {maxCount} 貫
      </div>
    </div>
  );
}

function UpgradeCard({ card, unlocked, alreadyApplied, canAfford, onSelect, selected }) {
  const disabled = !unlocked || alreadyApplied || !canAfford;
  return (
    <div
      className={`card upgrade${unlocked ? ' unlocked' : ''}${selected ? ' selected' : ''}${disabled ? ' disabled' : ''}`}
      onClick={() => !disabled && onSelect(card.id)}
    >
      <div className="unlock-badge">{alreadyApplied ? '適用済' : unlocked ? '解放済' : 'ロック'}</div>
      <div className="card-emoji">{card.emoji}</div>
      <div className="card-name">{card.name}</div>
      <div className="card-detail">{card.effect}</div>
      <div className="card-cost">💰{card.cost.toLocaleString()}</div>
      {selected && <div style={{ marginTop: 4, fontSize: '0.6rem', color: '#6c5ce7', fontWeight: 700 }}>✓ 選択中</div>}
    </div>
  );
}

export default function HandCards({
  // 仕入れ
  purchasedRice, onRiceChange,
  purchasedFish, onFishChange,
  // 製造計画
  plannedSushi, onSushiChange,
  workerCapacity,
  // ワーカー
  placedWorkers, workerLimit, onWorkerChange,
  // upgrade
  selectedUpgrade, onUpgradeSelect,
  cash, turn, cumulativeProfit, appliedUpgrades,
  buyPriceDiscount,
  disabled,
}) {
  const discount = 1 - buyPriceDiscount;
  const riceUnits = purchasedRice * RICE_CARD.gripsPerBag;

  // 各寿司の製造可能数（魚在庫・米在庫・ワーカーで制限）
  const totalPlanned = SUSHI_RECIPES.reduce((s, r) => s + (plannedSushi[r.id] || 0), 0);

  function maxForSushi(recipe) {
    const fishOwned = purchasedFish[recipe.fishId] || 0;
    const riceLeft = riceUnits - totalPlanned + (plannedSushi[recipe.id] || 0);
    const workerLeft = workerCapacity - totalPlanned + (plannedSushi[recipe.id] || 0);
    return Math.max(0, Math.min(fishOwned, riceLeft, workerLeft));
  }

  // 仕入れコスト小計
  const riceCost = purchasedRice * RICE_CARD.pricePerBag;
  let fishCostTotal = 0;
  FISH_CARDS.forEach((f) => { fishCostTotal += Math.floor(f.buyPrice * discount) * (purchasedFish[f.id] || 0); });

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
            <Stepper
              label={`🌾 米`}
              value={purchasedRice}
              onDec={() => onRiceChange(purchasedRice - 1)}
              onInc={() => onRiceChange(purchasedRice + 1)}
              max={RICE_CARD.maxBagsPerTurn}
              disabled={disabled}
              sub={`💰${RICE_CARD.pricePerBag}/袋 → ${riceUnits}合分 / 計 💰${riceCost.toLocaleString()}`}
            />
          </div>

          {/* 魚 */}
          <div className="hand-group">
            {FISH_CARDS.map((f) => {
              const unitPrice = Math.floor(f.buyPrice * discount);
              const qty = purchasedFish[f.id] || 0;
              return (
                <div key={f.id} className="card" style={{ minWidth: 88, maxWidth: 100 }}>
                  <div className="card-emoji">{f.emoji}</div>
                  <div className="card-name">{f.name}</div>
                  <div className="card-price">
                    <div className="buy">💰{unitPrice}/枚</div>
                  </div>
                  <div style={{ marginTop: 5, display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}>
                    <button
                      className="stepper-btn"
                      style={{ width: 22, height: 22, fontSize: '0.8rem' }}
                      disabled={disabled || qty <= 0}
                      onClick={() => onFishChange(f.id, qty - 1)}
                    >−</button>
                    <span style={{ fontWeight: 800, fontFamily: 'monospace', color: qty > 0 ? '#c0392b' : '#ccc', minWidth: 20, textAlign: 'center' }}>
                      {qty}
                    </span>
                    <button
                      className="stepper-btn"
                      style={{ width: 22, height: 22, fontSize: '0.8rem' }}
                      disabled={disabled}
                      onClick={() => onFishChange(f.id, qty + 1)}
                    >＋</button>
                  </div>
                  <div style={{ fontSize: '0.6rem', color: '#aaa', marginTop: 2 }}>
                    💰{(unitPrice * qty).toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ fontSize: '0.72rem', color: '#888', marginTop: 6, fontFamily: 'monospace' }}>
            仕入れ合計：💰{riceCost.toLocaleString()} + 💰{fishCostTotal.toLocaleString()} = <strong>💰{(riceCost + fishCostTotal).toLocaleString()}</strong>
          </div>
        </div>

        {/* ── 製造計画ゾーン ── */}
        <div style={{ background: '#f0f8f0', borderRadius: 8, padding: '10px 12px' }}>
          <div className="hand-group-label" style={{ color: '#27ae60', marginBottom: 6 }}>
            🍣 製造計画（寿司カードで何貫握るか決める）
            <span style={{ float: 'right', fontFamily: 'monospace', color: '#888' }}>
              計 {totalPlanned} / {Math.min(riceUnits, workerCapacity)} 貫
            </span>
          </div>
          <div className="hand-group">
            {SUSHI_RECIPES.map((recipe) => {
              const fishCard = FISH_CARDS.find((f) => f.id === recipe.fishId);
              const count = plannedSushi[recipe.id] || 0;
              const maxCount = maxForSushi(recipe);
              const noIngredient = (purchasedFish[recipe.fishId] || 0) === 0;
              return (
                <SushiCard
                  key={recipe.id}
                  recipe={recipe}
                  fishCard={fishCard}
                  count={count}
                  maxCount={maxCount + count}
                  onDec={() => onSushiChange(recipe.id, count - 1)}
                  onInc={() => onSushiChange(recipe.id, count + 1)}
                  disabled={disabled || noIngredient}
                />
              );
            })}
          </div>
          {riceUnits === 0 && (
            <div style={{ fontSize: '0.75rem', color: '#e17055', marginTop: 4 }}>⚠ 米を仕入れてください</div>
          )}
          {workerCapacity === 0 && (
            <div style={{ fontSize: '0.75rem', color: '#e17055', marginTop: 4 }}>⚠ 調理人を配置してください</div>
          )}
        </div>

        {/* ── ワーカー配置 ── */}
        <div className="hand-group">
          <div className="hand-group-label">👷 調理人の配置（直接労務費：💰5,000/人）</div>
          <Stepper
            label="配置人数"
            value={placedWorkers}
            onDec={() => onWorkerChange(placedWorkers - 1)}
            onInc={() => onWorkerChange(placedWorkers + 1)}
            max={workerLimit}
            disabled={disabled}
            sub={`上限 ${workerLimit}人 / 生産能力 ${workerCapacity} 貫`}
          />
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
