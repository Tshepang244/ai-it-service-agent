import React, { useState } from "react";
import { parseAIResponse, deriveBadges, formatTicketNumber, formatDateTime } from "../lib/incidentUtils";

export default function RightPanel({ thread, actions }) {
  const [noteText, setNoteText] = useState("");

  if (!thread || !thread.bot) {
    return (
      <aside className="right-panel">
        <div className="right-empty">
          <p className="right-empty-icon">📋</p>
          <p>Select or create an incident to see its details here.</p>
        </div>
      </aside>
    );
  }

  const { bot } = thread;
  const parsed = parseAIResponse(bot.text);
  const { priority, category } = deriveBadges(parsed, bot.escalated);
  const activity = [...bot.activity].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  const handleAddNote = () => {
    if (!noteText.trim()) return;
    actions.onAddNote(thread.id, noteText.trim());
    setNoteText("");
  };

  return (
    <aside className="right-panel">
      <section className="panel-block">
        <h3>📄 Incident Details</h3>
        <dl className="detail-list">
          <div>
            <dt>Incident ID</dt>
            <dd>{formatTicketNumber(bot.ticketNumber)}</dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>{formatDateTime(bot.timestamp)}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{bot.status}</dd>
          </div>
          <div>
            <dt>Priority</dt>
            <dd>
              {priority.emoji} {priority.label}
            </dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>
              {category.emoji} {category.label}
            </dd>
          </div>
        </dl>
      </section>

      <section className="panel-block">
        <h3>👥 Assignment</h3>
        <p className="assignment-text">Unassigned · Level 1 Queue</p>
        <button type="button" className="ghost-btn full-width" disabled title="Coming soon">
          Reassign
        </button>
      </section>

      <section className="panel-block">
        <h3>⚡ Actions</h3>
        <div className="note-input-row">
          <textarea
            placeholder="Add an internal note…"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            rows={2}
          />
          <button type="button" className="ghost-btn" onClick={handleAddNote}>
            Add Note
          </button>
        </div>
        {bot.notes.length > 0 && (
          <ul className="note-list">
            {bot.notes.map((n) => (
              <li key={n.id}>
                <span>{n.text}</span>
                <span className="note-time">{formatDateTime(n.timestamp)}</span>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className="ghost-btn full-width"
          onClick={() => actions.onEscalate(thread.id)}
          disabled={bot.escalated}
        >
          {bot.escalated ? "🚨 Already Escalated" : "🚀 Escalate Ticket"}
        </button>
        <button type="button" className="ghost-btn full-width" onClick={() => actions.onExportIncident(thread.id)}>
          📁 Export Incident (.txt)
        </button>
      </section>

      <section className="panel-block">
        <h3>🕒 Activity Timeline</h3>
        <ul className="timeline">
          {activity.map((a) => (
            <li key={a.id}>
              <span className="timeline-dot" />
              <div>
                <p className="timeline-label">{a.label}</p>
                <p className="timeline-time">{formatDateTime(a.timestamp)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
