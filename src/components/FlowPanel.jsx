import React from 'react';
import { INDIRECT_MATERIAL_CARDS, FIXED_COSTS } from '../constants.js';

const fmt = (n) => `💰${n.toLocaleString()}`;

function FlowBox({ label, amount, count, active, highlight }) {
  const isZero = amount === 0;
  return (
    <div className={`flow-box${active ? ' active' : ''}${highlight ? ' highlight' : ''}`}>
      <div className="flow-box-label">{label}</div>
      <div className={`flow-box-amount${isZero ? ' zero' : ''}`}>{fmt(amount)}</div>
      {count !== undefined && (
        <div className="flow-box-count">{count > 0 ? `${count} 貫` : '—'}</div>
      )}
    </div>
  );
}

function FlowArrow({ animating }) {
  return (
    <div className="flow-arrow">
      <div className="flow-arrow-line">
        {animating && <div className="flow-arrow-moving" />}
      </div>
      <div className="flow-arrow-head">▶</div>
    </div>
  );
}

export default function FlowPanel({ materialInventory, wip, productInventory, cogsAmount, activeStep, pl }) {
  return (
    <div className="section-card">
      <div className="section-title">② 原価フロー（材料在庫 → 仕掛品 → 製品 → 売上原価）</div>
      <div className="flow-panel">
        <div className="flow-row">
          <FlowBox label="材料在庫" amount={materialInventory.amount} count={materialInventory.count} active={activeStep === 0} />
          <FlowArrow animating={activeStep === 1} />
          <FlowBox label="仕掛品" amount={wip.amount} count={wip.count} active={activeStep === 1} highlight={activeStep === 1} />
          <FlowArrow animating={activeStep === 2} />
          <FlowBox label="製品在庫" amount={productInventory.amount} count={productInventory.count} active={activeStep === 2} />
          <FlowArrow animating={activeStep === 3} />
          <FlowBox label="売上原価" amount={cogsAmount} active={activeStep === 3} highlight={activeStep === 3} />
        </div>

        {pl && (
          <>
            {/* 仕掛品の3区分 */}
            <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              {/* 直接材料費 */}
              <div style={{ background: '#e8f8e8', border: '2px solid #27ae60', borderRadius: 8, padding: '8px 10px' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#27ae60', marginBottom: 4 }}>
                  直接材料費<br />{fmt(pl.directMaterial)}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#555' }}>🌾 米代：{fmt(pl.riceCost)}（{pl.purchasedRice}kg）</div>
                <div style={{ fontSize: '0.68rem', color: '#555' }}>🐟 魚代：{fmt(pl.fishCost)}</div>
              </div>

              {/* 直接労務費 */}
              <div style={{ background: '#e8f0ff', border: '2px solid #74b9ff', borderRadius: 8, padding: '8px 10px' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0984e3', marginBottom: 4 }}>
                  直接労務費<br />{fmt(pl.directLabor)}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#555' }}>
                  👷 直接配置：{pl.sumDirectWorkers}人
                </div>
                <div style={{ fontSize: '0.65rem', color: '#888' }}>寿司製造ラインに直接配置</div>
              </div>

              {/* 製造間接費 */}
              <div style={{ background: '#fff0ec', border: '2px solid #e17055', borderRadius: 8, padding: '8px 10px' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#e17055', marginBottom: 4 }}>
                  製造間接費<br />{fmt(pl.overhead)}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#555' }}>⚡ 光熱費：{fmt(pl.utilitiesFixed)}</div>
                {pl.indirectLaborCost > 0 && (
                  <div style={{ fontSize: '0.68rem', color: '#e17055' }}>
                    👷 間接労務費（振替）：{fmt(pl.indirectLaborCost)}
                    <span style={{ fontSize: '0.6rem', color: '#aaa' }}> ×{pl.indirectWorkers}人</span>
                  </div>
                )}
                {INDIRECT_MATERIAL_CARDS.map((c) => {
                  const qty = pl.purchasedIndirect[c.id] || 0;
                  return qty > 0 ? (
                    <div key={c.id} style={{ fontSize: '0.68rem', color: '#e17055' }}>
                      {c.emoji} {c.name}（振替）：{fmt(c.buyPrice * qty)}
                    </div>
                  ) : null;
                })}
              </div>
            </div>

            {/* 合計行 */}
            <div className="flow-summary" style={{ marginTop: 8 }}>
              <div className="flow-summary-item">
                <div className="label">仕掛品合計</div>
                <div className="value" style={{ fontWeight: 800, fontSize: '1rem' }}>{fmt(pl.wipTotal)}</div>
              </div>
              <div className="flow-summary-item">
                <div className="label">製品原価（1貫）</div>
                <div className="value">{fmt(pl.unitCost)}</div>
              </div>
              <div className="flow-summary-item">
                <div className="label">総製造数</div>
                <div className="value">{pl.totalGrips} 貫</div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
