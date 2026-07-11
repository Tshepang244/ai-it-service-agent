import React, { useEffect, useRef, useState } from "react";

export default function TopBar({
  onToggleSidebar,
  searchQuery,
  onSearchChange,
  searchInputRef,
  openCount,
  activityFeed,
  theme,
  onToggleTheme,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <header className="topbar">
      <button type="button" className="icon-btn hamburger" onClick={onToggleSidebar} aria-label="Toggle sidebar">
        ☰
      </button>

      <div className="topbar-search">
        <span className="search-icon">🔍</span>
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Search incidents, knowledge base, users…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="topbar-actions">
        <div className="notif-wrap" ref={notifRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notifications"
          >
            🔔
            {openCount > 0 && <span className="notif-count">{openCount}</span>}
          </button>
          {notifOpen && (
            <div className="notif-dropdown">
              <p className="notif-title">Recent activity</p>
              {activityFeed.length === 0 ? (
                <p className="notif-empty">Nothing yet — start a conversation.</p>
              ) : (
                activityFeed.map((n) => (
                  <div key={n.id} className="notif-item">
                    <span>{n.label}</span>
                    <span className="notif-time">{n.time}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <button type="button" className="icon-btn" onClick={onToggleTheme} aria-label="Toggle theme">
          {theme === "dark" ? "🌙" : "☀️"}
        </button>

        <div className="user-chip">
          <div className="user-avatar">🧑‍💻</div>
          <div className="user-meta">
            <p className="user-name">Alex Morgan</p>
            <p className="user-role">Admin</p>
          </div>
        </div>
      </div>
    </header>
  );
}
