import React, { useState, useEffect, useRef, useCallback } from "react";
import "./App.css";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import ChatPanel from "./components/ChatPanel";
import RightPanel from "./components/RightPanel";
import StatsFooter from "./components/StatsFooter";
import IncidentsView from "./components/IncidentsView";
import { NAV_ITEMS } from "./lib/nav";
import {
  INCIDENT_START,
  STORAGE_KEY,
  THEME_KEY,
  nowStamp,
  formatTime,
  formatTicketNumber,
  exportAllChat,
  exportIncident,
} from "./lib/incidentUtils";

/* ------------------------------------------------------------------ */
/*  CONFIG — the only thing you may need to point at your backend.    */
/*  Nothing about the request/response contract below has changed.    */
/* ------------------------------------------------------------------ */
const API_URL = import.meta.env.VITE_API_URL || "/chat";
function withActivity(bot, label) {
  return { ...bot, activity: [...bot.activity, { id: crypto.randomUUID(), label, timestamp: nowStamp() }] };
}

export default function App() {
  const [threads, setThreads] = useState([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [theme, setTheme] = useState("dark");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeNav, setActiveNav] = useState("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedThreadId, setSelectedThreadId] = useState(null);
  const [statusBannerVisible, setStatusBannerVisible] = useState(false);

  const scrollAnchorRef = useRef(null);
  const textareaRef = useRef(null);
  const searchInputRef = useRef(null);

  /* ---------- restore chat history + theme on first load ---------- */
  useEffect(() => {
    const savedThreads = localStorage.getItem(STORAGE_KEY);
    if (savedThreads) {
      try {
        const parsed = JSON.parse(savedThreads);
        if (Array.isArray(parsed)) setThreads(parsed);
      } catch {
        /* corrupted storage — start fresh rather than crash */
      }
    }
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
  }, []);

  /* ---------- persist on change ---------- */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  }, [threads]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.classList.toggle("light-theme", theme === "light");
  }, [theme]);

  /* ---------- keep a valid selected incident ---------- */
  useEffect(() => {
    if (!threads.some((t) => t.id === selectedThreadId)) {
      const lastBot = [...threads].reverse().find((t) => t.bot);
      setSelectedThreadId(lastBot ? lastBot.id : null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threads]);

  /* ---------- always scroll to newest message ---------- */
  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [threads, isSending]);

  const updateThread = useCallback((id, fn) => {
    setThreads((prev) => prev.map((t) => (t.id === id ? fn(t) : t)));
  }, []);

  /* ---------- backend call — UNCHANGED CONTRACT: POST /chat -> { message } / { userMessage, response, incident } ---------- */
  const sendToBackend = async (threadId, text) => {
    setIsSending(true);
    try {
      console.log("📤 SENDING TO:", API_URL, { message: text });

      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      const data = await res.json();

      console.log("📥 RESPONSE FROM BACKEND:", data);

      setThreads((prev) => {
        // Prefer the REAL row Supabase returned. Only fabricate a ticket
        // number if the backend genuinely didn't send one — if this
        // fallback ever fires, /chat isn't returning `incident`.
        const fallbackTicket = INCIDENT_START + prev.filter((t) => t.bot).length + 1;
        const ticket = data.incident?.ticket_number ?? fallbackTicket;
        const createdAt = data.incident?.created_at ?? nowStamp();
        const status = data.incident?.status ?? "New";

        return prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                error: null,
                bot: {
                  text: data.response,
                  timestamp: createdAt,
                  ticketNumber: ticket,
                  status,
                  resolvedAt: null,
                  escalated: false,
                  helpful: null,
                  notes: [],
                  activity: [
                    { id: crypto.randomUUID(), label: "Incident created", timestamp: createdAt },
                    { id: crypto.randomUUID(), label: "AI recommended a solution", timestamp: nowStamp() },
                  ],
                },
              }
            : t
        );
      });
      setSelectedThreadId(threadId);
    } catch {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId ? { ...t, error: "Couldn't reach the service desk. Please try again." } : t
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    const threadId = crypto.randomUUID();
    setThreads((prev) => [
      ...prev,
      { id: threadId, userText: trimmed, userTimestamp: nowStamp(), bot: null, error: null },
    ]);
    setInput("");
    sendToBackend(threadId, trimmed);
  };

  const handleRetry = (threadId) => {
    const thread = threads.find((t) => t.id === threadId);
    if (!thread || isSending) return;
    setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, error: null } : t)));
    sendToBackend(threadId, thread.userText);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    setThreads([]);
    localStorage.removeItem(STORAGE_KEY);
    setSelectedThreadId(null);
  };

  const handleQuickAction = (action) => {
    setActiveNav("dashboard");
    if (action === "new") {
      setTimeout(() => textareaRef.current?.focus(), 50);
    } else if (action === "search") {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else if (action === "status") {
      setStatusBannerVisible(true);
      setTimeout(() => setStatusBannerVisible(false), 2500);
    }
  };

  /* ---------- incident card / right panel actions ---------- */
  const cardActions = {
    onSelect: (id) => setSelectedThreadId(id),
    onCopy: (id) => updateThread(id, (t) => ({ ...t, bot: withActivity(t.bot, "Solution copied") })),
    onSendToUser: (id) => updateThread(id, (t) => ({ ...t, bot: withActivity(t.bot, "Sent to user") })),
    onHelpful: (id, val) =>
      updateThread(id, (t) => ({ ...t, bot: { ...t.bot, helpful: t.bot.helpful === val ? null : val } })),
    onStatusChange: (id, status) =>
      updateThread(id, (t) => {
        const resolvedAt = status === "Resolved" ? nowStamp() : null;
        const withNewActivity = withActivity(t.bot, `Status changed to ${status}`);
        return { ...t, bot: { ...withNewActivity, status, resolvedAt } };
      }),
    onRetry: handleRetry,
  };

  const panelActions = {
    onAddNote: (id, text) =>
      updateThread(id, (t) => {
        const note = { id: crypto.randomUUID(), text, timestamp: nowStamp() };
        const withNewActivity = withActivity(t.bot, "Internal note added");
        return { ...t, bot: { ...withNewActivity, notes: [...withNewActivity.notes, note] } };
      }),
    onEscalate: (id) =>
      updateThread(id, (t) => {
        if (t.bot.escalated) return t;
        const withNewActivity = withActivity(t.bot, "Escalated to Level 2 Support");
        return { ...t, bot: { ...withNewActivity, escalated: true } };
      }),
    onExportIncident: (id) => {
      const thread = threads.find((t) => t.id === id);
      if (!thread) return;
      exportIncident(thread);
      updateThread(id, (t) => ({ ...t, bot: withActivity(t.bot, "Exported incident") }));
    },
  };

  /* ---------- derived data for the shell ---------- */
  const isImplementedView = NAV_ITEMS.find((n) => n.key === activeNav)?.implemented;

  const filteredThreads = searchQuery.trim()
    ? threads.filter((t) => {
        const q = searchQuery.trim().toLowerCase();
        const inUser = t.userText.toLowerCase().includes(q);
        const inBot =
          t.bot && (t.bot.text.toLowerCase().includes(q) || String(t.bot.ticketNumber).includes(q));
        return inUser || inBot;
      })
    : threads;

  const selectedThread = threads.find((t) => t.id === selectedThreadId) || null;

  const openCount = threads.filter((t) => t.bot && t.bot.status !== "Resolved").length;

  const activityFeed = threads
    .filter((t) => t.bot)
    .flatMap((t) => t.bot.activity.map((a) => ({ ...a, ticket: formatTicketNumber(t.bot.ticketNumber) })))
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 6)
    .map((a) => ({ id: a.id, label: `${a.label} · ${a.ticket}`, time: formatTime(a.timestamp) }));

  return (
    <div className="dashboard-shell">
      <TopBar
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchInputRef={searchInputRef}
        openCount={openCount}
        activityFeed={activityFeed}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      />

      <div className="dashboard-body">
        <Sidebar
          collapsed={sidebarCollapsed}
          activeNav={activeNav}
          onNavClick={setActiveNav}
          onQuickAction={handleQuickAction}
        />

        {activeNav === "incidents" ? (
          <div className="dashboard-main">
            <IncidentsView
              threads={threads}
              onOpenIncident={(id) => {
                setSelectedThreadId(id);
                setActiveNav("dashboard");
              }}
              onStatusChange={cardActions.onStatusChange}
            />
          </div>
        ) : isImplementedView ? (
          <div className="dashboard-main">
            <div className="dashboard-content">
              <ChatPanel
                threads={filteredThreads}
                isSending={isSending}
                input={input}
                onInputChange={setInput}
                onKeyDown={handleKeyDown}
                onSend={handleSend}
                textareaRef={textareaRef}
                scrollAnchorRef={scrollAnchorRef}
                selectedThreadId={selectedThreadId}
                actions={cardActions}
                onClearChat={handleClearChat}
                onExportChat={() => exportAllChat(threads)}
                searchActive={searchQuery.trim().length > 0}
              />

              <RightPanel thread={selectedThread} actions={panelActions} />
            </div>

            <StatsFooter threads={threads} />
          </div>
        ) : (
          <ComingSoonPanel label={NAV_ITEMS.find((n) => n.key === activeNav)?.label} />
        )}
      </div>

      {statusBannerVisible && <div className="status-toast">✅ All systems operational</div>}
    </div>
  );
}

function ComingSoonPanel({ label }) {
  return (
    <div className="dashboard-main coming-soon-wrap">
      <div className="coming-soon">
        <div className="coming-soon-icon">🚧</div>
        <h2>{label} is coming soon</h2>
        <p>This sprint focused on the AI Chat Assistant. Head back to the Dashboard to keep working incidents.</p>
      </div>
    </div>
  );
}
