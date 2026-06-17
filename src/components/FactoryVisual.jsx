import React from 'react';
import { NETA_CARDS } from '../constants.js';

function ConveyorBelt({ running }) {
  return (
    <div className="conveyor">
      <div className={`conveyor-track${running ? '' : ' paused'}`}>
        {[...Array(6)].map((_, i) => (
          <div key={i} className="conveyor-segment" />
        ))}
      </div>
    </div>
  );
}

function SushiPlate({ netaId, delay = 0 }) {
  const card = NETA_CARDS.find((c) => c.id === netaId);
  if (!card) return null;
  const colorMap = { red: '#e74c3c', yellow: '#f1c40f', green: '#27ae60' };
  return (
    <div
      className="conveyor-item"
      style={{
        animationDelay: `${delay}s`,
        animationDuration: `${1.8 + delay * 0.2}s`,
      }}
      title={card.name}
    >
      {card.emoji}
    </div>
  );
}

export default function FactoryVisual({ placedWorkers, selectedNeta, totalGrips, phase }) {
  const isRunning = phase === 'production';

  return (
    <div className="section-card">
      <div className="section-title">① 回転寿司工場ビジュアル</div>
      <div className="factory-visual">

        {/* ネタ置き場 */}
        <div className="factory-zone">
          <div className="factory-zone-label">ネタ置き場</div>
          <div className={`factory-zone-box${selectedNeta.length > 0 ? ' has-items' : ''}`}>
            {selectedNeta.length === 0
              ? <span style={{color:'#ccc', fontSize:'0.75rem'}}>未選択</span>
              : selectedNeta.map((id) => {
                  const card = NETA_CARDS.find((c) => c.id === id);
                  return card ? <span key={id} title={card.name}>{card.emoji}</span> : null;
                })
            }
            <div className="factory-zone-count">{selectedNeta.length} 種</div>
          </div>
        </div>

        <ConveyorBelt running={isRunning} />

        {/* 調理台 */}
        <div className="factory-zone">
          <div className="factory-zone-label">調理台</div>
          <div className={`factory-zone-box${placedWorkers > 0 ? ' has-items' : ''}`}>
            {placedWorkers === 0
              ? <span style={{color:'#ccc', fontSize:'0.75rem'}}>未配置</span>
              : [...Array(placedWorkers)].map((_, i) => (
                  <span key={i}>👷</span>
                ))
            }
            <div className="factory-zone-count">{placedWorkers} 人</div>
          </div>
        </div>

        <ConveyorBelt running={isRunning} />

        {/* 回転レーン */}
        <div className="factory-zone" style={{minWidth: 130, position: 'relative'}}>
          <div className="factory-zone-label">回転レーン</div>
          <div className={`factory-zone-box${isRunning ? ' has-items' : ''}`} style={{overflow:'hidden', height: 80}}>
            {isRunning
              ? selectedNeta.map((id, i) => (
                  <SushiPlate key={id} netaId={id} delay={i * 0.5} />
                ))
              : <span style={{color:'#ccc', fontSize:'0.75rem'}}>待機中</span>
            }
            {totalGrips > 0 && (
              <div className="factory-zone-count">{totalGrips} 貫</div>
            )}
          </div>
        </div>

        <ConveyorBelt running={isRunning} />

        {/* 売上カウンター */}
        <div className="factory-zone">
          <div className="factory-zone-label">売上</div>
          <div className="factory-zone-box">
            <span style={{fontSize:'1.6rem'}}>💰</span>
            <div className="factory-zone-count">
              {phase === 'closing' ? '完了' : '—'}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
