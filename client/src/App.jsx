import React, { useState, useEffect, useRef, useCallback } from "react";
import "./App.css";

/* ------------------------------------------------------------------ */
/*  CONFIG — the only thing you may need to point at your Render URL. */
/*  Nothing about the request/response contract below has changed.    */
/* ------------------------------------------------------------------ */
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/chat";

const STORAGE_KEY = "helpdesk.chat.v1";
const INCIDENT_START = 100000; // first ticket will be INC-100001

/* ------------------------------------------------------------------ */
/*  Badge dictionaries — purely presentational, derived from the      */
/*  text the AI already returns. We never alter that text.            */
/* ------------------------------------------------------------------ */
const PRIORITY_MAP = [
  { key: "critical", label: "Critical", emoji: "🟣", className: "priority-critical" },
  { key: "high", label: "High", emoji: "🔴", className: "priority-high" },
  { key: "medium", label: "Medium", emoji: "🟡", className: "priority-medium" },
  { key: "low", label: "Low", emoji: "🟢", className: "priority-low" },
];

const CATEGORY_MAP = [
  { key: "printer", label: "Printer", emoji: "🖨" },
  { key: "network", label: "Network", emoji: "🌐" },
  { key: "wifi", label: "WiFi", emoji: "📡" },
  { key: "vpn", label: "VPN", emoji: "🔐" },
  { key: "hardware", label: "Hardware", emoji: "💻" },
  { key: "scanner", label: "Scanner", emoji: "🖱" },
  { key: "password", label: "Password", emoji: "👤" },
  { key: "email", label: "Email", emoji: "📧" },
];

/** Pull a priority + category badge out of the AI's existing response text.
 *  This is read-only parsing — it never mutates or hides the original text. */
function deriveIncidentMeta(responseText = "") {
  const text = responseText.toLowerCase();

  const priorityLine = extractLine(responseText, "🚦") || "";
  const categoryLine = extractLine(responseText, "🧠") || "";

  const priority =
    PRIORITY_MAP.find((p) => (priorityLine || text).toLowerCase().includes(p.key)) ||
    PRIORITY_MAP.find((p) => text.includes(p.key));

  const category =
    CATEGORY_MAP.find((c) => (categoryLine || text).toLowerCase().includes(c.key)) ||
    CATEGORY_MAP.find((c) => text.includes(c.key));

  return {
    priority: priority || { label: "Unclassified", emoji: "⚪", className: "priority-unknown" },
    category: category || { label: "General IT", emoji: "🗂" },
  };
}

function extractLine(text, marker) {
  const line = text.split("\n").find((l) => l.includes(marker));
  return line ? line.trim() : null;
}

function formatTicketNumber(n) {
  return `INC-${n}`;
}

function nowStamp() {
  return new Date().toISOString();
}

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

/* ------------------------------------------------------------------ */
/*  Typing indicator                                                   */
/* ------------------------------------------------------------------ */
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

/* ------------------------------------------------------------------ */
/*  Incident / bot message card                                        */
/* ------------------------------------------------------------------ */
function IncidentCard({ message }) {
  const [copied, setCopied] = useState(false);
  const { priority, category } = deriveIncidentMeta(message.text);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard API unavailable — fail silently, UI still usable */
    }
  };

  return (
    <div className="message-row bot-row">
      <div className="avatar bot-avatar">🤖</div>
      <div className="bubble bot-bubble incident-card">
        <div className="incident-header">
          <div className="incident-id-block">
            <span className="ticket-icon">🎫</span>
            <span className="incident-id">{formatTicketNumber(message.ticketNumber)}</span>
          </div>
          <span className="incident-time">{formatTime(message.timestamp)}</span>
        </div>

        <div className="badge-row">
          <span className={`badge ${priority.className || ""}`}>
            {priority.emoji} {priority.label}
          </span>
          <span className="badge badge-category">
            {category.emoji} {category.label}
          </span>
        </div>

        <div className="incident-body">
          {message.text.split("\n").map((line, i) => (
            <p key={i} className={line.trim() === "" ? "line-spacer" : "line"}>
              {line}
            </p>
          ))}
        </div>

        <button className="copy-btn" onClick={handleCopy} type="button">
          {copied ? "✅ Copied" : "📋 Copy Solution"}
        </button>
      </div>
    </div>
  );
}

function UserBubble({ message }) {
  return (
    <div className="message-row user-row">
      <div className="bubble user-bubble">
        <p className="line">{message.text}</p>
        <span className="user-time">{formatTime(message.timestamp)}</span>
      </div>
      <div className="avatar user-avatar">🧑</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  App                                                                 */
/* ------------------------------------------------------------------ */
export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  const scrollAnchorRef = useRef(null);
  const textareaRef = useRef(null);

  /* ---------- restore chat history on first load ---------- */
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setMessages(parsed);
      } catch {
        /* corrupted storage — start fresh rather than crash */
      }
    }
  }, []);

  /* ---------- persist on every change ---------- */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  /* ---------- always scroll to newest message ---------- */
  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isSending]);

  const nextTicketNumber = useCallback(() => {
    const botCount = messages.filter((m) => m.role === "bot").length;
    return INCIDENT_START + botCount + 1;
  }, [messages]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: trimmed,
      timestamp: nowStamp(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsSending(true);
    setError(null);

    try {
      // ---- UNCHANGED CONTRACT: POST /chat -> { message } ----
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });

      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);

      const data = await res.json();
      // ---- UNCHANGED CONTRACT: { userMessage, response } ----
      const botMessage = {
        id: crypto.randomUUID(),
        role: "bot",
        text: data.response,
        timestamp: nowStamp(),
        ticketNumber: nextTicketNumber(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      setError("Couldn't reach the service desk. Please try again.");
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const openTickets = messages.filter((m) => m.role === "bot").length;

  return (
    <div className="app-shell">
      <div className="ambient-glow glow-a" />
      <div className="ambient-glow glow-b" />

      {/* ---------------- Header ---------------- */}
      <header className="app-header">
        <div className="header-left">
          <div className="brand-logo">🛡️</div>
          <div className="brand-copy">
            <h1>Service Desk AI</h1>
            <p>Enterprise IT Support · Live Assistant</p>
          </div>
        </div>

        <div className="header-right">
          <div className="ticket-counter" title="Tickets generated this session">
            <span className="counter-dot" />
            {openTickets} {openTickets === 1 ? "ticket" : "tickets"} this session
          </div>
          <button className="clear-btn" onClick={handleClearChat} type="button">
            🗑 Clear Chat
          </button>
        </div>
      </header>

      {/* ---------------- Conversation ---------------- */}
      <main className="chat-window">
        {messages.length === 0 && !isSending && (
          <div className="empty-state">
            <div className="empty-icon">🖥️</div>
            <h2>Describe the issue you're facing</h2>
            <p>
              Try something like <em>"Printer not working"</em> or{" "}
              <em>"Can't connect to VPN"</em>. Every response becomes a tracked incident.
            </p>
          </div>
        )}

        {messages.map((m) =>
          m.role === "user" ? (
            <UserBubble key={m.id} message={m} />
          ) : (
            <IncidentCard key={m.id} message={m} />
          )
        )}

        {isSending && <TypingIndicator />}

        {error && <div className="error-banner">⚠️ {error}</div>}

        <div ref={scrollAnchorRef} />
      </main>

      {/* ---------------- Input bar ---------------- */}
      <footer className="input-bar">
        <textarea
          ref={textareaRef}
          className="chat-input"
          placeholder="Describe your IT issue…"
          value={input}
          rows={1}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isSending}
        />
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={isSending || !input.trim()}
          type="button"
        >
          {isSending ? (
            <>
              <span className="spinner" /> Sending...
            </>
          ) : (
            <>Send 🚀</>
          )}
        </button>
      </footer>
    </div>
  );
}
