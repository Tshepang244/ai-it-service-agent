import React, { useMemo, useState } from "react";
import {
  deriveBadges,
  formatDateTime,
  formatTicketNumber,
  parseAIResponse,
} from "../lib/incidentUtils";

export default function IncidentsView({
  threads,
  onOpenIncident,
  onStatusChange,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const incidents = useMemo(() => {
    return threads
      .filter((thread) => thread.bot)
      .map((thread) => {
        const parsed = parseAIResponse(thread.bot.text);
        const badges = deriveBadges(
          parsed,
          thread.bot.escalated
        );

        return {
          ...thread,
          priority: badges.priority,
          category: badges.category,
        };
      })
      .filter((thread) => {
        const query = search.trim().toLowerCase();

        const matchesSearch =
          !query ||
          thread.userText.toLowerCase().includes(query) ||
          formatTicketNumber(thread.bot.ticketNumber)
            .toLowerCase()
            .includes(query) ||
          thread.category.label
            .toLowerCase()
            .includes(query);

        const matchesStatus =
          statusFilter === "All" ||
          thread.bot.status === statusFilter;

        const matchesPriority =
          priorityFilter === "All" ||
          thread.priority.label === priorityFilter;

        const matchesCategory =
          categoryFilter === "All" ||
          thread.category.label === categoryFilter;

        return (
          matchesSearch &&
          matchesStatus &&
          matchesPriority &&
          matchesCategory
        );
      })
      .sort(
        (a, b) =>
          new Date(b.bot.timestamp) -
          new Date(a.bot.timestamp)
      );
  }, [
    threads,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
  ]);

  const categories = [
    ...new Set(
      threads
        .filter((thread) => thread.bot)
        .map((thread) => {
          const parsed = parseAIResponse(thread.bot.text);
          return deriveBadges(
            parsed,
            thread.bot.escalated
          ).category.label;
        })
    ),
  ];

  return (
    <div className="incidents-view">
      <div className="incidents-header">
        <div>
          <h2>🎫 Incidents</h2>
          <p>
            Manage and track service desk incidents.
          </p>
        </div>

        <div className="incident-count">
          {incidents.length} incident
          {incidents.length !== 1 ? "s" : ""}
        </div>
      </div>

      <div className="incident-toolbar">
        <input
          type="text"
          placeholder="Search incident ID, issue or category..."
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value)
          }
        >
          <option>All</option>
          <option>New</option>
          <option>In Progress</option>
          <option>Resolved</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(event) =>
            setPriorityFilter(event.target.value)
          }
        >
          <option>All</option>
          <option>Critical</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(event) =>
            setCategoryFilter(event.target.value)
          }
        >
          <option>All</option>

          {categories.map((category) => (
            <option key={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      <div className="incidents-table-wrap">
        <table className="incidents-table">
          <thead>
            <tr>
              <th>Incident ID</th>
              <th>Issue</th>
              <th>Priority</th>
              <th>Category</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {incidents.map((thread) => (
              <tr key={thread.id}>
                <td>
                  <button
                    className="incident-link"
                    onClick={() =>
                      onOpenIncident(thread.id)
                    }
                  >
                    {formatTicketNumber(
                      thread.bot.ticketNumber
                    )}
                  </button>
                </td>

                <td className="incident-issue">
                  {thread.userText}
                </td>

                <td>
                  <span
                    className={`incident-badge ${thread.priority.className}`}
                  >
                    {thread.priority.emoji}{" "}
                    {thread.priority.label}
                  </span>
                </td>

                <td>
                  <span className="incident-badge">
                    {thread.category.emoji}{" "}
                    {thread.category.label}
                  </span>
                </td>

                <td>
                  <select
                    className="incident-status-select"
                    value={thread.bot.status}
                    onChange={(event) =>
                      onStatusChange(
                        thread.id,
                        event.target.value
                      )
                    }
                  >
                    <option>New</option>
                    <option>In Progress</option>
                    <option>Resolved</option>
                  </select>
                </td>

                <td>
                  {formatDateTime(
                    thread.bot.timestamp
                  )}
                </td>

                <td>
                  <button
                    className="open-incident-btn"
                    onClick={() =>
                      onOpenIncident(thread.id)
                    }
                  >
                    Open
                  </button>
                </td>
              </tr>
            ))}

            {incidents.length === 0 && (
              <tr>
                <td
                  colSpan="7"
                  className="incidents-empty"
                >
                  No incidents match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}