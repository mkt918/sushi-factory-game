import React from 'react';
import { FISH_CARDS } from '../constants.js';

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
            <tr><td colSpan={2} style={{paddingTop:8}} /></tr>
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
          <div className="pl-breakdown-title">製造原価内訳</div>
          <div>直接材料費：{fmt(pl.directMaterial)}</div>
          <div style={{marginLeft:12, color:'#888'}}>🌾 米代：{fmt(pl.riceCost)}（{pl.purchasedRice}袋）</div>
          <div style={{marginLeft:12, color:'#888'}}>
            🐟 魚代：{fmt(pl.fishCost)}（
            {FISH_CARDS.filter(f => (pl.purchasedFish[f.id] || 0) > 0)
              .map(f => `${f.emoji}×${pl.purchasedFish[f.id]}`)
              .join('、') || '—'}
            ）
          </div>
          <div>直接労務費：{fmt(pl.directLabor)}</div>
          <div>製造間接費（光熱費）：{fmt(pl.overhead)}</div>
          <div style={{borderTop:'1px solid #ccc', marginTop:4, paddingTop:4, fontWeight:700}}>
            仕掛品合計：{fmt(pl.wipTotal)}　→　1貫あたり原価：{fmt(pl.unitCost)}
          </div>
          <div style={{marginTop:6}}><strong>販売明細：</strong></div>
          {pl.salesDetail.map((d) => (
            <div key={d.id} style={{marginLeft:8}}>
              {d.emoji} {d.name}：{d.grips}貫
              {d.grips < d.planned && <span style={{color:'#e17055'}}> (計画{d.planned}貫→素材不足で削減)</span>}
              　× 売 💰{d.sellPrice} = {fmt(d.revenue)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
