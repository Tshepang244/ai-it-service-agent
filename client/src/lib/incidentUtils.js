export const INCIDENT_START = 100000;
export const STORAGE_KEY = "helpdesk.threads.v2";
export const THEME_KEY = "helpdesk.theme.v1";

export const PRIORITY_MAP = [
  {
    key: "critical",
    label: "Critical",
    emoji: "🟣",
    className: "priority-critical",
  },
  {
    key: "high",
    label: "High",
    emoji: "🔴",
    className: "priority-high",
  },
  {
    key: "medium",
    label: "Medium",
    emoji: "🟡",
    className: "priority-medium",
  },
  {
    key: "low",
    label: "Low",
    emoji: "🟢",
    className: "priority-low",
  },
];

export const CATEGORY_MAP = [
  { key: "printer", label: "Printer", emoji: "🖨️" },
  { key: "network", label: "Network", emoji: "🌐" },
  { key: "wifi", label: "WiFi", emoji: "📡" },
  { key: "wi-fi", label: "WiFi", emoji: "📡" },
  { key: "vpn", label: "VPN", emoji: "🔐" },
  { key: "hardware", label: "Hardware", emoji: "💻" },
  { key: "scanner", label: "Scanner", emoji: "🖱️" },
  { key: "password", label: "Password", emoji: "👤" },
  { key: "email", label: "Email", emoji: "📧" },
];

const UNKNOWN_PRIORITY = {
  key: "unknown",
  label: "Unclassified",
  emoji: "⚪",
  className: "priority-unknown",
};

const UNKNOWN_CATEGORY = {
  key: "general",
  label: "General IT",
  emoji: "🗂️",
};

const SECTION_MARKERS = [
  { key: "issue", marker: "📌" },
  { key: "priority", marker: "🚦" },
  { key: "category", marker: "🧠" },
  { key: "steps", marker: "🛠" },
  { key: "escalation", marker: "🔁" },
];

export function parseAIResponse(text = "") {
  const lines = text.split("\n");
  const sections = {};
  let currentKey = null;

  lines.forEach((line) => {
    const hit = SECTION_MARKERS.find((section) =>
      line.includes(section.marker)
    );

    if (hit) {
      currentKey = hit.key;

      if (!sections[currentKey]) {
        sections[currentKey] = [];
      }

      const markerIndex = line.indexOf(hit.marker);

      let inlineText = line
        .slice(markerIndex + hit.marker.length)
        .trim();

      inlineText = inlineText.replace(
        /^(Issue|Priority|Category|Steps|Escalation)\s*:\s*/i,
        ""
      );

      if (inlineText) {
        sections[currentKey].push(inlineText);
      }

      return;
    }

    if (currentKey && line.trim() !== "") {
      sections[currentKey].push(line.trim());
    }
  });

  return {
    hasStructure: Object.keys(sections).length > 0,
    sections,
    raw: text,
  };
}

export function deriveBadges(parsed, escalated) {
  const raw = parsed.raw.toLowerCase();

  const priorityText = (
    parsed.sections.priority || []
  )
    .join(" ")
    .toLowerCase();

  const categoryText = (
    parsed.sections.category || []
  )
    .join(" ")
    .toLowerCase();

  let priority =
    PRIORITY_MAP.find((item) =>
      priorityText.includes(item.key)
    ) ||
    PRIORITY_MAP.find((item) =>
      raw.includes(item.key)
    ) ||
    UNKNOWN_PRIORITY;

  if (escalated) {
    priority =
      PRIORITY_MAP.find(
        (item) => item.key === "critical"
      ) || UNKNOWN_PRIORITY;
  }

  // Specific device/application detection takes priority
  const CATEGORY_RULES = [
    {
      label: "Scanner",
      keywords: [
        "scanner",
        "barcode scanner",
        "zebra scanner",
        "scanning",
        "not scanning",
      ],
    },
    {
      label: "Printer",
      keywords: [
        "printer",
        "printing",
        "print queue",
        "paper jam",
      ],
    },
    {
      label: "VPN",
      keywords: [
        "vpn",
        "virtual private network",
      ],
    },
    {
      label: "Network",
      keywords: [
        "network",
        "ethernet",
        "lan",
        "connection",
        "connectivity",
      ],
    },
    {
      label: "WiFi",
      keywords: [
        "wifi",
        "wi-fi",
        "wireless",
      ],
    },
    {
      label: "Email",
      keywords: [
        "email",
        "outlook",
        "mailbox",
      ],
    },
    {
      label: "Password",
      keywords: [
        "password",
        "locked out",
        "login",
        "sign in",
      ],
    },
  ];

  const detectedRule = CATEGORY_RULES.find((rule) =>
    rule.keywords.some((keyword) =>
      raw.includes(keyword)
    )
  );

  let category;

  if (detectedRule) {
    category =
      CATEGORY_MAP.find(
        (item) => item.label === detectedRule.label
      ) || UNKNOWN_CATEGORY;
  } else {
    category =
      CATEGORY_MAP.find((item) =>
        categoryText.includes(item.key)
      ) ||
      CATEGORY_MAP.find((item) =>
        raw.includes(item.key)
      ) ||
      UNKNOWN_CATEGORY;
  }

  return {
    priority,
    category,
  };
}

export function cleanStepLine(line) {
  return line.replace(
    /^\s*(\d+[.)]|[-•*])\s*/,
    ""
  );
}

export function formatTicketNumber(number) {
  return `INC-${number}`;
}

export function nowStamp() {
  return new Date().toISOString();
}

export function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function formatDuration(ms) {
  if (
    ms == null ||
    Number.isNaN(ms) ||
    ms < 0
  ) {
    return "–";
  }

  const mins = Math.round(ms / 60000);

  if (mins < 60) {
    return `${mins}m`;
  }

  const hours = Math.floor(mins / 60);
  const remainingMinutes = mins % 60;

  return `${hours}h ${remainingMinutes}m`;
}

export function exportAllChat(threads) {
  const lines = threads.flatMap((thread) => {
    const output = [
      `You: ${thread.userText}`,
    ];

    if (thread.bot) {
      output.push(
        `AI (${formatTicketNumber(
          thread.bot.ticketNumber
        )}): ${thread.bot.text}`
      );
    }

    return output;
  });

  downloadTextFile(
    lines.join("\n\n"),
    `helpdesk-chat-${Date.now()}.txt`
  );
}

export function exportIncident(thread) {
  if (!thread?.bot) return;

  const lines = [
    `Ticket: ${formatTicketNumber(
      thread.bot.ticketNumber
    )}`,
    `Created: ${thread.bot.timestamp}`,
    `Status: ${thread.bot.status}`,
    "",
    `User report: ${thread.userText}`,
    "",
    thread.bot.text,
  ];

  if (thread.bot.notes?.length) {
    lines.push("", "Internal notes:");

    thread.bot.notes.forEach((note) => {
      lines.push(`- ${note.text}`);
    });
  }

  downloadTextFile(
    lines.join("\n"),
    `${formatTicketNumber(
      thread.bot.ticketNumber
    )}.txt`
  );
}

function downloadTextFile(content, filename) {
  const blob = new Blob([content], {
    type: "text/plain",
  });

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;

  document.body.appendChild(anchor);

  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(url);
}