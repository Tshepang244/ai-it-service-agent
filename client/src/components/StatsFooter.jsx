import React from "react";
import { parseAIResponse, deriveBadges, formatDuration } from "../lib/incidentUtils";
import DonutChart from "./DonutChart";

export default function StatsFooter({ threads }) {
  const botThreads = threads.filter((t) => t.bot);
  const total = botThreads.length;
  const resolved = botThreads.filter((t) => t.bot.status === "Resolved" && t.bot.resolvedAt);
  const open = total - resolved.length;

  const avgMs = resolved.length
    ? resolved.reduce((sum, t) => sum + (new Date(t.bot.resolvedAt) - new Date(t.bot.timestamp)), 0) /
      resolved.length
    : null;

  const categoryTally = {};
  botThreads.forEach((t) => {
    const parsed = parseAIResponse(t.bot.text);
    const { category } = deriveBadges(parsed, t.bot.escalated);
    const key = `${category.emoji} ${category.label}`;
    categoryTally[key] = (categoryTally[key] || 0) + 1;
  });
  const categoryData = Object.entries(categoryTally)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  return (
    <section className="stats-footer">
      <div className="stats-cards">
        <h3 className="stats-title">Today's Overview</h3>
        <div className="stats-grid">
          <div className="stat-card">
            <p className="stat-label">Total Incidents</p>
            <p className="stat-value">{total}</p>
          </div>
          <div className="stat-card">
            <p className="stat-label">Open Incidents</p>
            <p className="stat-value">{open}</p>
          </div>
          <div className="stat-card">
            <p className="stat-label">Resolved</p>
            <p className="stat-value">{resolved.length}</p>
          </div>
          <div className="stat-card">
            <p className="stat-label">Avg. Resolution Time</p>
            <p className="stat-value">{avgMs == null ? "–" : formatDuration(avgMs)}</p>
          </div>
        </div>
      </div>

      <div className="stats-chart">
        <h3 className="stats-title">Top Categories</h3>
        {total === 0 ? (
          <div className="donut-empty">Send a message to see category trends</div>
        ) : (
          <DonutChart data={categoryData} />
        )}
      </div>
    </section>
  );
}
