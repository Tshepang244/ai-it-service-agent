import React from "react";

const COLORS = ["#4f7cff", "#34d399", "#fbbf24", "#b17bff", "#fb5555", "#22d3ee", "#f472b6"];

export default function DonutChart({ data }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) return <div className="donut-empty">No data yet</div>;

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 100 100" className="donut-svg">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
        {data.map((d, i) => {
          const dash = (d.value / total) * circumference;
          const offset = -cumulative;
          cumulative += dash;
          return (
            <circle
              key={d.label}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={COLORS[i % COLORS.length]}
              strokeWidth="14"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={offset}
              transform="rotate(-90 50 50)"
            />
          );
        })}
      </svg>
      <div className="donut-legend">
        {data.map((d, i) => (
          <div className="legend-row" key={d.label}>
            <span className="legend-dot" style={{ background: COLORS[i % COLORS.length] }} />
            <span className="legend-label">{d.label}</span>
            <span className="legend-value">
              {d.value} ({Math.round((d.value / total) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
