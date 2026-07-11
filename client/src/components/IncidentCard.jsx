import React, { useState } from "react";
import {
  parseAIResponse,
  deriveBadges,
  cleanStepLine,
  formatTicketNumber,
  formatTime,
} from "../lib/incidentUtils";

const STATUS_FLOW = ["New", "In Progress", "Resolved"];

export default function IncidentCard({ thread, selected, actions }) {
  const [copied, setCopied] = useState(false);
  const { bot } = thread;
  const parsed = parseAIResponse(bot.text);
  const { priority, category } = deriveBadges(parsed, bot.escalated);

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(bot.text);
      setCopied(true);
      actions.onCopy(thread.id);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable — fail silently, UI still usable */
    }
  };

  const handleSendToUser = (e) => {
    e.stopPropagation();
    const subject = encodeURIComponent(`Resolution for ${formatTicketNumber(bot.ticketNumber)}`);
    const body = encodeURIComponent(bot.text);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
    actions.onSendToUser(thread.id);
  };

  return (
    <div className="message-row bot-row" onClick={() => actions.onSelect(thread.id)}>
      <div className="avatar bot-avatar">🤖</div>
      <div className={`bubble bot-bubble incident-card ${selected ? "selected" : ""}`}>
        <div className="incident-header">
          <span className="incident-flag">📄</span>
          <span className="incident-created-label">Incident Created</span>
          <span className="incident-id">{formatTicketNumber(bot.ticketNumber)}</span>
          <span className="incident-time">{formatTime(bot.timestamp)}</span>
        </div>

        <div className="incident-meta-grid">
          <div>
            <p className="meta-label">Priority</p>
            <span className={`badge ${priority.className || ""}`}>
              {priority.emoji} {priority.label}
            </span>
          </div>
          <div>
            <p className="meta-label">Category</p>
            <span className="badge badge-category">
              {category.emoji} {category.label}
            </span>
          </div>
          <div>
            <p className="meta-label">Status</p>
            <select
              className={`status-select status-${bot.status.toLowerCase().replace(" ", "-")}`}
              value={bot.status}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => actions.onStatusChange(thread.id, e.target.value)}
            >
              {STATUS_FLOW.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="incident-body">
          {parsed.hasStructure ? (
            <>
              {parsed.sections.issue && (
                <div className="incident-section">
                  <p className="section-title">Issue</p>
                  <p className="section-text">{parsed.sections.issue.join(" ")}</p>
                </div>
              )}
              {parsed.sections.steps && (
                <div className="incident-section">
                  <p className="section-title">Recommended Steps</p>
                  <ol className="steps-list">
                    {parsed.sections.steps.map((s, i) => (
                      <li key={i}>{cleanStepLine(s)}</li>
                    ))}
                  </ol>
                </div>
              )}
              {parsed.sections.escalation && (
                <div className="incident-section">
                  <p className="section-title">Escalation</p>
                  <p className="section-text">{parsed.sections.escalation.join(" ")}</p>
                </div>
              )}
            </>
          ) : (
            bot.text.split("\n").map((line, i) => (
              <p key={i} className={line.trim() === "" ? "line-spacer" : "line"}>
                {line}
              </p>
            ))
          )}
        </div>

        {bot.escalated && <div className="escalated-flag">🚨 Escalated to Level 2 Support</div>}

        <div className="incident-footer">
          <div className="helpful-row">
            <span>Was this helpful?</span>
            <button
              type="button"
              className={`vote-btn ${bot.helpful === true ? "active" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                actions.onHelpful(thread.id, true);
              }}
            >
              👍
            </button>
            <button
              type="button"
              className={`vote-btn ${bot.helpful === false ? "active" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                actions.onHelpful(thread.id, false);
              }}
            >
              👎
            </button>
          </div>
          <div className="incident-btn-row">
            <button type="button" className="ghost-btn" onClick={handleCopy}>
              {copied ? "✅ Copied" : "📋 Copy Solution"}
            </button>
            <button type="button" className="ghost-btn" onClick={handleSendToUser}>
              ✉️ Send to User
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
