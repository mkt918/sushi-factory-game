import React from 'react';
import { FISH_CARDS, INDIRECT_MATERIAL_CARDS } from '../constants.js';

const fmt = (n) => (n >= 0 ? `💰${n.toLocaleString()}` : `−💰${Math.abs(n).toLocaleString()}`);

export default function PLStatement({ pl, turn }) {
  if (!pl) return null;
  return (
    <div className="section-card">
      <div className="section-title">損益計算書（第 {turn} ターン）</div>
      <div className="pl-panel">
        <table className="pl-table">
          <tbody>
            <tr><td className="label">売上高</td><td className="amount">{fmt(pl.sales)}</td></tr>
            <tr><td className="label">　売上原価</td><td className="amount">（{fmt(pl.cogs)}）</td></tr>
            <tr className="divider"><td colSpan={2} /></tr>
            <tr className={pl.grossProfit >= 0 ? 'positive' : 'negative'}>
              <td className="label"><strong>売上総利益（粗利）</strong></td>
              <td className="amount">{fmt(pl.grossProfit)}</td>
            </tr>
            <tr><td colSpan={2} style={{ paddingTop: 8 }} /></tr>
            <tr><td className="label">販売費及び一般管理費</td><td /></tr>
            <tr><td className="label">　家賃</td><td className="amount">（{fmt(pl.sgaExpense)}）</td></tr>
            <tr className="divider"><td colSpan={2} /></tr>
            <tr className={`total ${pl.operatingProfit >= 0 ? 'positive' : 'negative'}`}>
              <td className="label"><strong>営業利益</strong></td>
              <td className="amount">{fmt(pl.operatingProfit)}</td>
            </tr>
          </tbody>
        </table>

        <div className="pl-breakdown">
          <div className="pl-breakdown-title">製造原価明細（仕掛品の構成）</div>

          <div style={{ marginTop: 6 }}>
            <span style={{ color: '#27ae60', fontWeight: 700 }}>▶ 直接材料費：{fmt(pl.directMaterial)}</span>
            <div style={{ marginLeft: 12 }}>🌾 米代：{fmt(pl.riceCost)}（{pl.purchasedRice}kg）</div>
            <div style={{ marginLeft: 12 }}>
              🐟 魚代：{fmt(pl.fishCost)}（
              {FISH_CARDS.filter(f => (pl.purchasedFish[f.id] || 0) > 0)
                .map(f => `${f.emoji}×${pl.purchasedFish[f.id]}`)
                .join('、') || '—'}）
            </div>
          </div>

          <div style={{ marginTop: 6 }}>
            <span style={{ color: '#0984e3', fontWeight: 700 }}>▶ 直接労務費：{fmt(pl.directLabor)}</span>
            <div style={{ marginLeft: 12 }}>
              👷 直接配置 {pl.sumDirectWorkers}人（寿司製造ライン）
            </div>
            {pl.salesDetail.filter(d => d.workers > 0).map(d => (
              <div key={d.id} style={{ marginLeft: 20, color: '#555', fontSize: '0.8rem' }}>
                {d.emoji} {d.name}ライン：{d.workers}人
              </div>
            ))}
          </div>

          <div style={{ marginTop: 6 }}>
            <span style={{ color: '#e17055', fontWeight: 700 }}>▶ 製造間接費：{fmt(pl.overhead)}</span>
            <div style={{ marginLeft: 12 }}>⚡ 光熱費（固定）：{fmt(pl.utilitiesFixed)}</div>
            {pl.indirectLaborCost > 0 && (
              <div style={{ marginLeft: 12, color: '#e17055' }}>
                👷 間接労務費（振替）：{fmt(pl.indirectLaborCost)}（{pl.indirectWorkers}人 × 間接作業）
              </div>
            )}
            {INDIRECT_MATERIAL_CARDS.map((c) => {
              const qty = pl.purchasedIndirect[c.id] || 0;
              return qty > 0 ? (
                <div key={c.id} style={{ marginLeft: 12, color: '#e17055' }}>
                  {c.emoji} {c.name}（間接材料費→振替）：{fmt(c.buyPrice * qty)}（{qty}{c.unit}）
                </div>
              ) : null;
            })}
          </div>

          <div style={{ borderTop: '1px solid #ccc', marginTop: 6, paddingTop: 6, fontWeight: 700 }}>
            仕掛品合計：{fmt(pl.wipTotal)}　→　1貫あたり原価：{fmt(pl.unitCost)}
          </div>

          <div style={{ marginTop: 8 }}><strong>販売明細：</strong></div>
          {pl.salesDetail.map((d) => (
            <div key={d.id} style={{ marginLeft: 8, fontSize: '0.82rem' }}>
              {d.emoji} {d.name}（{d.workers}人→能力{d.workerGrips}貫）：
              実 {d.grips}貫 × {fmt(d.sellPrice)} = {fmt(d.revenue)}
              {d.grips < d.workerGrips && d.grips < d.workers * 100 && (
                <span style={{ color: '#e17055', fontSize: '0.72rem' }}> 魚不足で削減</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
