import React, { useState, useCallback, useEffect } from 'react';
import { INITIAL_STATE, UPGRADE_CARDS } from './constants.js';
import { calcTurn } from './gameLogic.js';
import FlowPanel from './components/FlowPanel.jsx';
import HandCards from './components/HandCards.jsx';
import FactoryVisual from './components/FactoryVisual.jsx';
import PLStatement from './components/PLStatement.jsx';
import './styles/game.css';

const fmt = (n) => (n >= 0 ? `💰${n.toLocaleString()}` : `−💰${Math.abs(n).toLocaleString()}`);

export default function App() {
  const [state, setState] = useState(INITIAL_STATE);
  const [activeStep, setActiveStep] = useState(null);
  const [showFinal, setShowFinal] = useState(false);

  // フロー状態（アニメーション中に変化させる）
  const [flowDisplay, setFlowDisplay] = useState({
    materialInventory: { amount: 0, count: 0 },
    wip: { amount: 0, count: 0 },
    productInventory: { amount: 0, count: 0 },
    cogsAmount: 0,
  });

  const isSetupPhase = state.phase === 'setup';
  const isProductionPhase = state.phase === 'production';
  const isClosingPhase = state.phase === 'closing';

  const handleWorkerChange = (n) => {
    if (!isSetupPhase) return;
    setState((s) => ({ ...s, placedWorkers: Math.max(0, Math.min(n, s.workerLimit)) }));
  };

  const handleRiceChange = (n) => {
    if (!isSetupPhase) return;
    setState((s) => ({ ...s, riceBags: Math.max(0, n) }));
  };

  const handleNetaToggle = (id) => {
    if (!isSetupPhase) return;
    setState((s) => {
      const already = s.selectedNeta.includes(id);
      return {
        ...s,
        selectedNeta: already
          ? s.selectedNeta.filter((x) => x !== id)
          : [...s.selectedNeta, id],
      };
    });
  };

  const handleUpgradeSelect = (id) => {
    if (!isSetupPhase) return;
    setState((s) => ({ ...s, selectedUpgrade: s.selectedUpgrade === id ? null : id }));
  };

  const canStartProduction = state.placedWorkers > 0 && state.selectedNeta.length > 0 && state.riceBags > 0;

  const handleStartProduction = useCallback(async () => {
    if (!canStartProduction) return;

    // upgradeを適用（コスト確認）
    let workingState = { ...state };
    if (state.selectedUpgrade) {
      const upCard = UPGRADE_CARDS.find((c) => c.id === state.selectedUpgrade);
      if (upCard && workingState.cash >= upCard.cost) {
        workingState = upCard.apply(workingState);
        workingState.cash -= upCard.cost;
        workingState.appliedUpgrades = [...workingState.appliedUpgrades, upCard.id];
      }
    }

    const result = calcTurn({
      placedWorkers: workingState.placedWorkers,
      riceBags: workingState.riceBags,
      selectedNetaIds: workingState.selectedNeta,
      kitchenLevel: workingState.kitchenLevel,
      gripsMultiplier: workingState.gripsMultiplier,
      buyPriceDiscount: workingState.buyPriceDiscount,
      cash: workingState.cash,
      laneCapacity: workingState.laneCapacity,
    });

    // フェーズ移行
    setState((s) => ({ ...s, phase: 'production' }));

    // ステップアニメーション
    for (let step = 0; step < result.steps.length; step++) {
      setActiveStep(step);
      setFlowDisplay(result.steps[step]);
      await new Promise((r) => setTimeout(r, 900));
    }
    setActiveStep(null);

    // 決算フェーズへ
    const newCash = workingState.cash + result.pl.operatingProfit;
    const newCumulative = workingState.cumulativeProfit + result.pl.operatingProfit;

    setState((s) => ({
      ...workingState,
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
  }, [state, canStartProduction]);

  const handleNextTurn = () => {
    if (state.turn >= state.maxTurns) {
      setShowFinal(true);
      return;
    }
    setState((s) => ({
      ...s,
      turn: s.turn + 1,
      phase: 'setup',
      placedWorkers: 0,
      riceBags: 0,
      selectedNeta: [],
      selectedUpgrade: null,
      currentPL: null,
      materialInventory: { amount: 0, count: 0 },
      wip: { amount: 0, count: 0 },
      productInventory: { amount: 0, count: 0 },
      cogsAmount: 0,
    }));
    setFlowDisplay({
      materialInventory: { amount: 0, count: 0 },
      wip: { amount: 0, count: 0 },
      productInventory: { amount: 0, count: 0 },
      cogsAmount: 0,
    });
  };

  const handleRestart = () => {
    setState(INITIAL_STATE);
    setFlowDisplay({
      materialInventory: { amount: 0, count: 0 },
      wip: { amount: 0, count: 0 },
      productInventory: { amount: 0, count: 0 },
      cogsAmount: 0,
    });
    setActiveStep(null);
    setShowFinal(false);
  };

  const totalGrips = isProductionPhase || isClosingPhase
    ? (state.currentPL ? state.currentPL.totalGrips : 0)
    : 0;

  return (
    <div className="app-wrapper">
      {/* ヘッダー */}
      <div className="header">
        <h1>🍣 回転寿司工場 — 原価計算シミュレーター</h1>
        <div className="header-info">
          <span className="cash">{fmt(state.cash)}</span>
          <span>累計利益 {fmt(state.cumulativeProfit)}</span>
          <span className="turn-badge">第 {state.turn} / {state.maxTurns} ターン</span>
          <span style={{color: isSetupPhase ? '#74b9ff' : isProductionPhase ? '#fdcb6e' : '#55efc4', fontWeight:700}}>
            {isSetupPhase ? '仕込み中' : isProductionPhase ? '営業中' : '決算'}
          </span>
        </div>
      </div>

      {/* ① 工場ビジュアル */}
      <FactoryVisual
        placedWorkers={state.placedWorkers}
        selectedNeta={state.selectedNeta}
        totalGrips={totalGrips}
        phase={state.phase}
      />

      {/* ② フロー図（最重要） */}
      <FlowPanel
        materialInventory={flowDisplay.materialInventory}
        wip={flowDisplay.wip}
        productInventory={flowDisplay.productInventory}
        cogsAmount={flowDisplay.cogsAmount}
        activeStep={activeStep}
        pl={isClosingPhase ? state.currentPL : null}
      />

      {/* ③ 手札エリア */}
      <HandCards
        placedWorkers={state.placedWorkers}
        workerLimit={state.workerLimit}
        riceBags={state.riceBags}
        onRiceChange={handleRiceChange}
        selectedNeta={state.selectedNeta}
        onWorkerChange={handleWorkerChange}
        onNetaToggle={handleNetaToggle}
        selectedUpgrade={state.selectedUpgrade}
        onUpgradeSelect={handleUpgradeSelect}
        cash={state.cash}
        turn={state.turn}
        cumulativeProfit={state.cumulativeProfit}
        appliedUpgrades={state.appliedUpgrades}
        disabled={!isSetupPhase}
      />

      {/* アクションボタン */}
      <div className="action-area">
        {isSetupPhase && (
          <button
            className="btn btn-primary"
            onClick={handleStartProduction}
            disabled={!canStartProduction}
          >
            🔔 営業開始！
          </button>
        )}
        {isProductionPhase && (
          <button className="btn btn-secondary" disabled>
            ⏳ 営業中...
          </button>
        )}
        {isClosingPhase && (
          <button
            className="btn btn-gold"
            onClick={handleNextTurn}
          >
            {state.turn >= state.maxTurns ? '📊 最終決算を見る' : '▶ 次のターンへ'}
          </button>
        )}
      </div>

      {/* P/L（決算フェーズのみ） */}
      {isClosingPhase && state.currentPL && (
        <PLStatement pl={state.currentPL} turn={state.turn} />
      )}

      {/* 最終決算画面 */}
      {showFinal && (
        <FinalScreen plHistory={state.plHistory} onRestart={handleRestart} />
      )}
    </div>
  );
}

function FinalScreen({ plHistory, onRestart }) {
  const totalSales = plHistory.reduce((s, h) => s + h.pl.sales, 0);
  const totalCogs = plHistory.reduce((s, h) => s + h.pl.cogs, 0);
  const totalGross = plHistory.reduce((s, h) => s + h.pl.grossProfit, 0);
  const totalSGA = plHistory.reduce((s, h) => s + h.pl.sgaExpense, 0);
  const totalOP = plHistory.reduce((s, h) => s + h.pl.operatingProfit, 0);
  const fmt = (n) => (n >= 0 ? `💰${n.toLocaleString()}` : `−💰${Math.abs(n).toLocaleString()}`);

  return (
    <div className="final-screen">
      <div className="final-card">
        <div className="final-title">📊 最終決算書</div>
        <div className="final-subtitle">全10ターンお疲れ様でした！</div>

        <table className="history-table">
          <thead>
            <tr>
              <th>T</th>
              <th>売上高</th>
              <th>売上原価</th>
              <th>粗利</th>
              <th>営業利益</th>
            </tr>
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
              <td>{fmt(totalSales)}</td>
              <td className="neg">{fmt(totalCogs)}</td>
              <td className={totalGross >= 0 ? 'pos' : 'neg'}>{fmt(totalGross)}</td>
              <td className={totalOP >= 0 ? 'pos' : 'neg'}><strong>{fmt(totalOP)}</strong></td>
            </tr>
          </tbody>
        </table>

        <div style={{fontSize:'1.3rem', fontWeight:800, margin:'16px 0', color: totalOP >= 0 ? '#27ae60' : '#c0392b'}}>
          累計営業利益：{fmt(totalOP)}
        </div>
        <div style={{fontSize:'0.85rem', color:'#888', marginBottom:20}}>
          {totalOP >= 300000
            ? '🏆 優秀！原価管理をマスターしました！'
            : totalOP >= 100000
            ? '👍 良い成績！もう少し材料費を絞れるかも？'
            : totalOP >= 0
            ? '📘 黒字達成！製造間接費の配賦を見直してみよう。'
            : '💸 赤字...労務費や固定費の回収を意識してみよう！'}
        </div>

        <button className="btn btn-primary" onClick={onRestart}>
          🔄 もう一度プレイ
        </button>
      </div>
    </div>
  );
}
