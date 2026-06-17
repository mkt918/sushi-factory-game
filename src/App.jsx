import React, { useState, useCallback } from 'react';
import { INITIAL_STATE, UPGRADE_CARDS, emptyFish, emptyIndirect, emptyDirectWorkers, SUSHI_RECIPES } from './constants.js';
import { calcTurn, gripsPerWorker } from './gameLogic.js';
import FlowPanel from './components/FlowPanel.jsx';
import HandCards from './components/HandCards.jsx';
import FactoryVisual from './components/FactoryVisual.jsx';
import PLStatement from './components/PLStatement.jsx';
import './styles/game.css';

const fmt = (n) => (n >= 0 ? `💰${n.toLocaleString()}` : `−💰${Math.abs(n).toLocaleString()}`);

const EMPTY_FLOW = {
  materialInventory: { amount: 0, count: 0 },
  wip: { amount: 0, count: 0 },
  productInventory: { amount: 0, count: 0 },
  cogsAmount: 0,
};

export default function App() {
  const [state, setState] = useState(INITIAL_STATE);
  const [activeStep, setActiveStep] = useState(null);
  const [flowDisplay, setFlowDisplay] = useState(EMPTY_FLOW);
  const [showFinal, setShowFinal] = useState(false);

  const isSetup = state.phase === 'setup';
  const isProd = state.phase === 'production';
  const isClose = state.phase === 'closing';

  const sumDirect = SUSHI_RECIPES.reduce((s, r) => s + (state.directWorkers[r.id] || 0), 0);
  const totalPlannedGrips = SUSHI_RECIPES.reduce((s, r) => {
    const gpw = gripsPerWorker(state.kitchenLevel, state.gripsMultiplier);
    return s + Math.min((state.directWorkers[r.id] || 0) * gpw, state.purchasedFish[r.fishId] || 0);
  }, 0);

  const canStart = state.totalWorkers > 0
    && state.purchasedRice > 0
    && sumDirect > 0
    && totalPlannedGrips > 0
    && sumDirect <= state.totalWorkers;

  // ── ハンドラ ──
  const handleTotalWorkersChange = (n) => {
    setState((s) => {
      const clamped = Math.max(0, Math.min(n, s.workerLimit));
      // 直接配置が合計を超えないよう丸める
      const sumD = SUSHI_RECIPES.reduce((sum, r) => sum + (s.directWorkers[r.id] || 0), 0);
      if (sumD > clamped) {
        // 超過分を後ろから削る
        const newDW = { ...s.directWorkers };
        let excess = sumD - clamped;
        [...SUSHI_RECIPES].reverse().forEach((r) => {
          if (excess <= 0) return;
          const cut = Math.min(newDW[r.id] || 0, excess);
          newDW[r.id] = (newDW[r.id] || 0) - cut;
          excess -= cut;
        });
        return { ...s, totalWorkers: clamped, directWorkers: newDW };
      }
      return { ...s, totalWorkers: clamped };
    });
  };

  const handleDirectWorkerChange = (id, n) => {
    setState((s) => {
      const sumOthers = SUSHI_RECIPES.filter(r => r.id !== id)
        .reduce((sum, r) => sum + (s.directWorkers[r.id] || 0), 0);
      const maxForThis = s.totalWorkers - sumOthers;
      const clamped = Math.max(0, Math.min(n, maxForThis));
      return { ...s, directWorkers: { ...s.directWorkers, [id]: clamped } };
    });
  };

  const handleRiceChange = (n) =>
    setState((s) => ({ ...s, purchasedRice: Math.max(0, n) }));

  const handleFishChange = (id, n) =>
    setState((s) => ({ ...s, purchasedFish: { ...s.purchasedFish, [id]: Math.max(0, n) } }));

  const handleIndirectChange = (id, n) =>
    setState((s) => ({ ...s, purchasedIndirect: { ...s.purchasedIndirect, [id]: Math.max(0, n) } }));

  const handleUpgradeSelect = (id) =>
    setState((s) => ({ ...s, selectedUpgrade: s.selectedUpgrade === id ? null : id }));

  // ── 営業開始 ──
  const handleStartProduction = useCallback(async () => {
    if (!canStart) return;

    let ws = { ...state };
    if (ws.selectedUpgrade) {
      const card = UPGRADE_CARDS.find((c) => c.id === ws.selectedUpgrade);
      if (card && ws.cash >= card.cost) {
        ws = card.apply(ws);
        ws.cash -= card.cost;
        ws.appliedUpgrades = [...ws.appliedUpgrades, card.id];
      }
    }

    const result = calcTurn({
      totalWorkers: ws.totalWorkers,
      directWorkers: ws.directWorkers,
      purchasedRice: ws.purchasedRice,
      purchasedFish: ws.purchasedFish,
      purchasedIndirect: ws.purchasedIndirect,
      kitchenLevel: ws.kitchenLevel,
      gripsMultiplier: ws.gripsMultiplier,
      buyPriceDiscount: ws.buyPriceDiscount,
      laneCapacity: ws.laneCapacity,
    });

    setState((s) => ({ ...s, phase: 'production' }));

    for (let step = 0; step < result.steps.length; step++) {
      setActiveStep(step);
      setFlowDisplay(result.steps[step]);
      await new Promise((r) => setTimeout(r, 900));
    }
    setActiveStep(null);

    const newCash = ws.cash + result.pl.operatingProfit;
    const newCumulative = ws.cumulativeProfit + result.pl.operatingProfit;

    setState((s) => ({
      ...ws,
      phase: 'closing',
      cash: newCash,
      cumulativeProfit: newCumulative,
      materialInventory: result.materialInventory,
      wip: result.wip,
      productInventory: result.productInventory,
      cogsAmount: result.cogsAmount,
      currentPL: result.pl,
      plHistory: [...s.plHistory, { turn: s.turn, pl: result.pl }],
    }));

    setFlowDisplay({
      materialInventory: result.materialInventory,
      wip: result.wip,
      productInventory: result.productInventory,
      cogsAmount: result.cogsAmount,
    });
  }, [state, canStart]);

  const handleNextTurn = () => {
    if (state.turn >= state.maxTurns) { setShowFinal(true); return; }
    setState((s) => ({
      ...s,
      turn: s.turn + 1,
      phase: 'setup',
      purchasedRice: 0,
      purchasedFish: emptyFish(),
      purchasedIndirect: emptyIndirect(),
      totalWorkers: 0,
      directWorkers: emptyDirectWorkers(),
      selectedUpgrade: null,
      currentPL: null,
      ...EMPTY_FLOW,
    }));
    setFlowDisplay(EMPTY_FLOW);
  };

  const handleRestart = () => {
    setState(INITIAL_STATE);
    setFlowDisplay(EMPTY_FLOW);
    setActiveStep(null);
    setShowFinal(false);
  };

  const totalGripsForVisual = isClose && state.currentPL ? state.currentPL.totalGrips : 0;
  const selectedNetaForVisual = SUSHI_RECIPES
    .filter((r) => (state.directWorkers[r.id] || 0) > 0)
    .map((r) => r.id);

  return (
    <div className="app-wrapper">
      <div className="header">
        <h1>🍣 回転寿司工場 原価計算シミュレーター</h1>
        <div className="header-info">
          <span className="cash">{fmt(state.cash)}</span>
          <span>累計利益 {fmt(state.cumulativeProfit)}</span>
          <span className="turn-badge">第 {state.turn} / {state.maxTurns} ターン</span>
          <span style={{ color: isSetup ? '#74b9ff' : isProd ? '#fdcb6e' : '#55efc4', fontWeight: 700 }}>
            {isSetup ? '仕込み中' : isProd ? '営業中' : '決算'}
          </span>
        </div>
      </div>

      <FactoryVisual
        placedWorkers={state.totalWorkers}
        selectedNeta={selectedNetaForVisual}
        totalGrips={totalGripsForVisual}
        phase={state.phase}
      />

      <FlowPanel
        materialInventory={flowDisplay.materialInventory}
        wip={flowDisplay.wip}
        productInventory={flowDisplay.productInventory}
        cogsAmount={flowDisplay.cogsAmount}
        activeStep={activeStep}
        pl={isClose ? state.currentPL : null}
      />

      <HandCards
        purchasedRice={state.purchasedRice}
        onRiceChange={handleRiceChange}
        purchasedFish={state.purchasedFish}
        onFishChange={handleFishChange}
        purchasedIndirect={state.purchasedIndirect}
        onIndirectChange={handleIndirectChange}
        totalWorkers={state.totalWorkers}
        onTotalWorkersChange={handleTotalWorkersChange}
        directWorkers={state.directWorkers}
        onDirectWorkerChange={handleDirectWorkerChange}
        workerLimit={state.workerLimit}
        kitchenLevel={state.kitchenLevel}
        gripsMultiplier={state.gripsMultiplier}
        selectedUpgrade={state.selectedUpgrade}
        onUpgradeSelect={handleUpgradeSelect}
        cash={state.cash}
        turn={state.turn}
        cumulativeProfit={state.cumulativeProfit}
        appliedUpgrades={state.appliedUpgrades}
        buyPriceDiscount={state.buyPriceDiscount}
        disabled={!isSetup}
      />

      <div className="action-area">
        {isSetup && (
          <button className="btn btn-primary" onClick={handleStartProduction} disabled={!canStart}>
            🔔 営業開始！
          </button>
        )}
        {isProd && <button className="btn btn-secondary" disabled>⏳ 営業中...</button>}
        {isClose && (
          <button className="btn btn-gold" onClick={handleNextTurn}>
            {state.turn >= state.maxTurns ? '📊 最終決算を見る' : '▶ 次のターンへ'}
          </button>
        )}
      </div>

      {isClose && state.currentPL && <PLStatement pl={state.currentPL} turn={state.turn} />}
      {showFinal && <FinalScreen plHistory={state.plHistory} onRestart={handleRestart} />}
    </div>
  );
}

function FinalScreen({ plHistory, onRestart }) {
  const total = (key) => plHistory.reduce((s, h) => s + h.pl[key], 0);
  const totalOP = total('operatingProfit');

  return (
    <div className="final-screen">
      <div className="final-card">
        <div className="final-title">📊 最終決算書</div>
        <div className="final-subtitle">全10ターンお疲れ様でした！</div>
        <table className="history-table">
          <thead>
            <tr><th>T</th><th>売上高</th><th>売上原価</th><th>粗利</th><th>営業利益</th></tr>
          </thead>
          <tbody>
            {plHistory.map(({ turn, pl }) => (
              <tr key={turn}>
                <td>{turn}</td>
                <td>{fmt(pl.sales)}</td>
                <td className="neg">{fmt(pl.cogs)}</td>
                <td className={pl.grossProfit >= 0 ? 'pos' : 'neg'}>{fmt(pl.grossProfit)}</td>
                <td className={pl.operatingProfit >= 0 ? 'pos' : 'neg'}>{fmt(pl.operatingProfit)}</td>
              </tr>
            ))}
            <tr>
              <td>計</td>
              <td>{fmt(total('sales'))}</td>
              <td className="neg">{fmt(total('cogs'))}</td>
              <td className={total('grossProfit') >= 0 ? 'pos' : 'neg'}>{fmt(total('grossProfit'))}</td>
              <td className={totalOP >= 0 ? 'pos' : 'neg'}><strong>{fmt(totalOP)}</strong></td>
            </tr>
          </tbody>
        </table>
        <div style={{ fontSize: '1.3rem', fontWeight: 800, margin: '16px 0', color: totalOP >= 0 ? '#27ae60' : '#c0392b' }}>
          累計営業利益：{fmt(totalOP)}
        </div>
        <div style={{ fontSize: '0.85rem', color: '#888', marginBottom: 20 }}>
          {totalOP >= 3000000 ? '🏆 優秀！原価管理をマスターしました！'
            : totalOP >= 1000000 ? '👍 良い成績！間接費の振替を理解できましたか？'
            : totalOP >= 0 ? '📘 黒字達成！製造間接費の配賦を見直してみよう。'
            : '💸 赤字...間接作業員が多すぎると製造間接費が膨らみます！'}
        </div>
        <button className="btn btn-primary" onClick={onRestart}>🔄 もう一度プレイ</button>
      </div>
    </div>
  );
}
