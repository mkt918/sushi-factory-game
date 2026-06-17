import React from 'react';
import { NETA_CARDS, UPGRADE_CARDS, RICE_CARD } from '../constants.js';
import { isUpgradeUnlocked } from '../gameLogic.js';

function NetaCard({ card, selected, disabled, onToggle }) {
  return (
    <div
      className={`card${selected ? ' selected' : ''}${disabled ? ' disabled' : ''}`}
      onClick={() => !disabled && onToggle(card.id)}
      title={`仕入¥${card.buyPrice} / 販売¥${card.sellPrice}`}
    >
      <div className="card-emoji">{card.emoji}</div>
      <div className="card-name">
        <span className={`plate-dot ${card.plateColor}`} />
        {card.name}
      </div>
      <div className="card-price">
        <div className="buy">仕入 ¥{card.buyPrice}</div>
        <div className="sell">販売 ¥{card.sellPrice}</div>
      </div>
      {selected && (
        <div style={{marginTop:4, fontSize:'0.6rem', color:'#c0392b', fontWeight:700}}>✓ 選択中</div>
      )}
    </div>
  );
}

function UpgradeCard({ card, unlocked, alreadyApplied, canAfford, onSelect, selected }) {
  const disabled = !unlocked || alreadyApplied || !canAfford;
  return (
    <div
      className={`card upgrade${unlocked ? ' unlocked' : ''}${selected ? ' selected' : ''}${disabled ? ' disabled' : ''}`}
      onClick={() => !disabled && onSelect(card.id)}
      title={card.effect}
    >
      <div className="unlock-badge">{alreadyApplied ? '適用済' : unlocked ? '解放済' : 'ロック'}</div>
      <div className="card-emoji">{card.emoji}</div>
      <div className="card-name">{card.name}</div>
      <div className="card-detail">{card.effect}</div>
      <div className="card-cost">¥{card.cost.toLocaleString()}</div>
      {selected && <div style={{marginTop:4, fontSize:'0.6rem', color:'#6c5ce7', fontWeight:700}}>✓ 選択中</div>}
    </div>
  );
}

export default function HandCards({
  placedWorkers, workerLimit,
  riceBags, onRiceChange,
  selectedNeta, onWorkerChange,
  onNetaToggle, selectedUpgrade, onUpgradeSelect,
  cash, turn, cumulativeProfit, appliedUpgrades,
  disabled,
}) {
  const riceCapacity = riceBags * RICE_CARD.gripsPerBag;
  const riceCost = riceBags * RICE_CARD.pricePerBag;

  return (
    <div className="section-card">
      <div className="section-title">③ 手札エリア（配置するカードを選択）</div>
      <div className="hand-area">

        {/* 米仕入れ */}
        <div className="hand-group">
          <div className="hand-group-label">🌾 米の仕入れ（直接材料費①：💰{RICE_CARD.pricePerBag}/袋 × {RICE_CARD.gripsPerBag}貫/袋）</div>
          <div className="worker-stepper">
            <div className="worker-stepper-label">仕入れ袋数</div>
            <button
              className="stepper-btn"
              disabled={disabled || riceBags <= 0}
              onClick={() => onRiceChange(riceBags - 1)}
            >−</button>
            <div className="stepper-value">{riceBags}</div>
            <button
              className="stepper-btn"
              disabled={disabled || riceBags >= RICE_CARD.maxBagsPerTurn}
              onClick={() => onRiceChange(riceBags + 1)}
            >＋</button>
            <div className="stepper-max">
              {riceCapacity}貫分 / 費用 💰{riceCost.toLocaleString()}
            </div>
          </div>
        </div>

        {/* ワーカー配置 */}
        <div className="hand-group">
          <div className="hand-group-label">👷 調理人の配置（直接労務費：💰5,000/人）</div>
          <div className="worker-stepper">
            <div className="worker-stepper-label">配置人数</div>
            <button
              className="stepper-btn"
              disabled={disabled || placedWorkers <= 0}
              onClick={() => onWorkerChange(placedWorkers - 1)}
            >−</button>
            <div className="stepper-value">{placedWorkers}</div>
            <button
              className="stepper-btn"
              disabled={disabled || placedWorkers >= workerLimit}
              onClick={() => onWorkerChange(placedWorkers + 1)}
            >＋</button>
            <div className="stepper-max">上限 {workerLimit}人</div>
          </div>
        </div>

        {/* ネタ選択 */}
        <div className="hand-group">
          <div className="hand-group-label">🍣 仕込むネタを選択（複数選択可）</div>
          {NETA_CARDS.map((card) => (
            <NetaCard
              key={card.id}
              card={card}
              selected={selectedNeta.includes(card.id)}
              disabled={disabled || riceBags === 0}
              onToggle={onNetaToggle}
            />
          ))}
        </div>

        {/* upgradeカード */}
        <div className="hand-group">
          <div className="hand-group-label">⬆️ 設備投資（今ターン1枚まで）</div>
          {UPGRADE_CARDS.map((card) => {
            const unlocked = isUpgradeUnlocked(card, { turn, cumulativeProfit });
            const alreadyApplied = appliedUpgrades.includes(card.id);
            const canAfford = cash >= card.cost;
            return (
              <UpgradeCard
                key={card.id}
                card={card}
                unlocked={unlocked}
                alreadyApplied={alreadyApplied}
                canAfford={canAfford}
                selected={selectedUpgrade === card.id}
                onSelect={onUpgradeSelect}
                disabled={disabled}
              />
            );
          })}
        </div>

      </div>
    </div>
  );
}
