import React from 'react';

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
  // activeStep: 0=仕入, 1=製造投入, 2=製品完成, 3=販売確定, null=待機
  const animating = activeStep !== null && activeStep !== undefined;

  return (
    <div className="section-card">
      <div className="section-title">② 原価フロー（材料 → 仕掛品 → 製品 → 売上原価）</div>
      <div className="flow-panel">
        <div className="flow-row">
          <FlowBox
            label="材料在庫"
            amount={materialInventory.amount}
            count={materialInventory.count}
            active={activeStep === 0}
          />
          <FlowArrow animating={activeStep === 1} />
          <FlowBox
            label="仕掛品"
            amount={wip.amount}
            count={wip.count}
            active={activeStep === 1}
            highlight={activeStep === 1}
          />
          <FlowArrow animating={activeStep === 2} />
          <FlowBox
            label="製品在庫"
            amount={productInventory.amount}
            count={productInventory.count}
            active={activeStep === 2}
          />
          <FlowArrow animating={activeStep === 3} />
          <FlowBox
            label="売上原価"
            amount={cogsAmount}
            active={activeStep === 3}
            highlight={activeStep === 3}
          />
        </div>

        {pl && (
          <div className="flow-summary">
            <div className="flow-summary-item">
              <div className="label">🌾 米代（直接材料費①）</div>
              <div className="value">{fmt(pl.riceCost)} <span style={{color:'#aaa',fontWeight:400}}>×{pl.riceBags}袋</span></div>
            </div>
            <div className="flow-summary-item">
              <div className="label">🐟 ネタ代（直接材料費②）</div>
              <div className="value">{fmt(pl.netaCost)}</div>
            </div>
            <div className="flow-summary-item">
              <div className="label">直接材料費 合計</div>
              <div className="value" style={{fontWeight:800}}>{fmt(pl.directMaterial)}</div>
            </div>
            <div className="flow-summary-item">
              <div className="label">直接労務費</div>
              <div className="value">{fmt(pl.directLabor)}</div>
            </div>
            <div className="flow-summary-item">
              <div className="label">製造間接費（光熱費）</div>
              <div className="value">{fmt(pl.overhead)}</div>
            </div>
            <div className="flow-summary-item">
              <div className="label">仕掛品合計</div>
              <div className="value" style={{fontSize:'0.9rem', fontWeight:800}}>{fmt(pl.wipTotal)}</div>
            </div>
            <div className="flow-summary-item">
              <div className="label">製品原価（1貫）</div>
              <div className="value">{fmt(pl.unitCost)}</div>
            </div>
            <div className="flow-summary-item">
              <div className="label">総握り数</div>
              <div className="value">{pl.totalGrips} 貫
                {pl.riceCapacity < pl.totalGrips + 1 && <span style={{color:'#e17055',fontSize:'0.65rem'}}> (米上限)</span>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
