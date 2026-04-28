// Demo agent pool used for AI auto-assignment.
// Names are deterministic per ticket id so the same ticket always shows the same agent
// across the user portal, admin console, and notifications — without DB schema changes.

export type DemoAgent = {
  name: string;
  initials: string;
  specialty: "IT" | "Billing" | "Complaint" | "General";
};

export const DEMO_AGENTS: DemoAgent[] = [
  { name: "Rohit Sharma",     initials: "RS", specialty: "IT" },
  { name: "Priya Verma",      initials: "PV", specialty: "Billing" },
  { name: "Aarav Patel",      initials: "AP", specialty: "IT" },
  { name: "Ananya Iyer",      initials: "AI", specialty: "Complaint" },
  { name: "Vikram Singh",     initials: "VS", specialty: "General" },
  { name: "Neha Kapoor",      initials: "NK", specialty: "Billing" },
  { name: "Arjun Mehta",      initials: "AM", specialty: "IT" },
  { name: "Kavya Nair",       initials: "KN", specialty: "Complaint" },
  { name: "Rahul Joshi",      initials: "RJ", specialty: "General" },
  { name: "Sneha Reddy",      initials: "SR", specialty: "Billing" },
  { name: "Karan Malhotra",   initials: "KM", specialty: "IT" },
  { name: "Isha Bhatt",       initials: "IB", specialty: "Complaint" },
  { name: "Manish Gupta",     initials: "MG", specialty: "General" },
  { name: "Divya Rao",        initials: "DR", specialty: "Billing" },
  { name: "Siddharth Khanna", initials: "SK", specialty: "IT" },
];

/** Stable string -> int hash. */
function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Pick an agent for a ticket. Prefers agents whose specialty matches the
 * ticket category; falls back to a deterministic pick across the full pool.
 */
export function pickAgentForTicket(ticketId: string, category?: string | null): DemoAgent {
  const pool = category
    ? DEMO_AGENTS.filter((a) => a.specialty === category)
    : DEMO_AGENTS;
  const list = pool.length ? pool : DEMO_AGENTS;
  return list[hashString(ticketId) % list.length];
}

export function agentColor(name: string): string {
  const colors = [
    "from-blue-500 to-cyan-500",
    "from-purple-500 to-pink-500",
    "from-emerald-500 to-teal-500",
    "from-amber-500 to-orange-500",
    "from-rose-500 to-red-500",
    "from-indigo-500 to-violet-500",
  ];
  return colors[hashString(name) % colors.length];
}
