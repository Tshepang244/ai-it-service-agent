import React from "react";
import IncidentCard from "./IncidentCard";
import { formatTime } from "../lib/incidentUtils";

export default function ChatPanel({
  threads,
  isSending,
  input,
  onInputChange,
  onKeyDown,
  onSend,
  textareaRef,
  scrollAnchorRef,
  selectedThreadId,
  actions,
  onClearChat,
  onExportChat,
  searchActive,
}) {
  const lastThreadId = threads.length ? threads[threads.length - 1].id : null;

  return (
    <section className="chat-panel">
      <div className="chat-panel-header">
        <div className="chat-panel-title">
          <span className="ai-logo">✨</span>
          <h2>AI Helpdesk Assistant</h2>
          <span className="ai-pill">AI</span>
        </div>
        <div className="chat-panel-actions">
          <button type="button" className="ghost-btn" onClick={onClearChat}>
            🗑 Clear Chat
          </button>
          <button type="button" className="solid-btn" onClick={onExportChat}>
            ⬆ Export Chat
          </button>
        </div>
      </div>

      <div className="chat-scroll">
        {threads.length === 0 && !isSending && (
          <div className="empty-state">
            <div className="empty-icon">🖥️</div>
            <h3>{searchActive ? "No incidents match your search" : "Describe the issue you're facing"}</h3>
            {!searchActive && (
              <p>
                Try <em>"Printer not working"</em> or <em>"Can't connect to VPN"</em>. Every response becomes a
                tracked incident.
              </p>
            )}
          </div>
        )}

        {threads.map((t) => (
          <div className="thread" key={t.id}>
            <div className="message-row user-row">
              <div className="bubble user-bubble">
                <p className="line">{t.userText}</p>
                <span className="user-time">{formatTime(t.userTimestamp)}</span>
              </div>
              <div className="avatar user-avatar">🧑</div>
            </div>

            {t.bot ? (
              <IncidentCard thread={t} selected={t.id === selectedThreadId} actions={actions} />
            ) : t.error ? (
              <div className="message-row bot-row">
                <div className="avatar bot-avatar">🤖</div>
                <div className="bubble bot-bubble error-bubble">
                  <p>⚠️ {t.error}</p>
                  <button type="button" className="retry-btn" onClick={() => actions.onRetry(t.id)}>
                    Retry
                  </button>
                </div>
              </div>
            ) : isSending && t.id === lastThreadId ? (
              <TypingIndicator />
            ) : null}
          </div>
        ))}

        <div ref={scrollAnchorRef} />
      </div>

      <div className="input-bar">
        <textarea
          ref={textareaRef}
          className="chat-input"
          placeholder="Type your IT issue here…"
          rows={1}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={isSending}
        />
        <button className="send-btn" onClick={onSend} disabled={isSending || !input.trim()} type="button">
          {isSending ? <span className="spinner" /> : "➤"}
        </button>
      </div>
    </section>
  );
}

function TypingIndicator() {
  return (
    <div className="message-row bot-row">
      <div className="avatar bot-avatar">🤖</div>
      <div className="bubble bot-bubble typing-bubble">
        <span className="typing-text">AI is analysing your incident</span>
        <span className="typing-dots">
          <span className="dot" />
          <span className="dot" />
          <span className="dot" />
        </span>
      </div>
    </div>
  );
}
