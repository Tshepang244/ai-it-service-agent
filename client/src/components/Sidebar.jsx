import React from "react";
import { NAV_ITEMS } from "../lib/nav";

export default function Sidebar({ collapsed, activeNav, onNavClick, onQuickAction }) {
  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-brand">
        <span className="brand-icon">🛡️</span>
        {!collapsed && <span className="brand-name">AI IT Service Desk</span>}
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`nav-item ${activeNav === item.key ? "active" : ""}`}
            onClick={() => onNavClick(item.key)}
            title={collapsed ? item.label : undefined}
          >
            <span className="nav-icon">{item.icon}</span>
            {!collapsed && <span className="nav-label">{item.label}</span>}
            {!collapsed && item.badge && <span className="nav-badge">{item.badge}</span>}
          </button>
        ))}
      </nav>

      {!collapsed && (
        <div className="sidebar-quick-actions">
          <p className="quick-actions-title">Quick actions</p>
          <button type="button" className="quick-action new-incident" onClick={() => onQuickAction("new")}>
            <span>➕</span> New Incident
          </button>
          <button type="button" className="quick-action" onClick={() => onQuickAction("search")}>
            <span>🔍</span> Search KB
          </button>
          <button type="button" className="quick-action" onClick={() => onQuickAction("status")}>
            <span>📶</span> Check System Status
          </button>
        </div>
      )}

      <div className="sidebar-footer">
        <span className="status-dot" />
        {!collapsed && (
          <div>
            <p className="status-title">System Status</p>
            <p className="status-sub">All Systems Operational</p>
          </div>
        )}
      </div>
    </aside>
  );
}
