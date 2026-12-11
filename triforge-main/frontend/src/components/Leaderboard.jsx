import React from "react";

function Column({ title, rows, unitLabel }) {
  return (
    <div className="tf-lb-col">
      <div className="tf-lb-title">{title}</div>
      {rows.length === 0 && <div className="tf-muted tf-lb-empty">Nothing yet — be first.</div>}
      <ol className="tf-lb-list">
        {rows.map((r, i) => (
          <li key={r.name} className="tf-lb-row">
            <span className="tf-lb-rank">{i + 1}</span>
            <span className="tf-lb-name">{r.name}</span>
            <span className="tf-lb-count">
              {r.count} {unitLabel}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Leaderboard({ data }) {
  if (!data) return <div className="tf-muted">Loading leaderboard…</div>;
  return (
    <div className="tf-card tf-leaderboard">
      <div className="tf-form-title">Community leaderboard</div>
      <p className="tf-form-sub">Who's donating the most, and who's rescuing the most.</p>
      <div className="tf-lb-grid">
        <Column title="Top kitchens" rows={data.kitchens} unitLabel="donated" />
        <Column title="Top rescuers" rows={data.rescuers} unitLabel="pickups" />
      </div>
    </div>
  );
}
