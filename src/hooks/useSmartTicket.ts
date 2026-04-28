// Smart Ticket Intelligence: Auto-priority, auto-category, duplicate detection

const KEYWORD_MAP: Record<string, { category: string; priority: string }> = {
  // Billing keywords
  "payment": { category: "Billing", priority: "high" },
  "invoice": { category: "Billing", priority: "medium" },
  "refund": { category: "Billing", priority: "high" },
  "charge": { category: "Billing", priority: "high" },
  "billing": { category: "Billing", priority: "medium" },
  "subscription": { category: "Billing", priority: "medium" },
  "price": { category: "Billing", priority: "low" },
  "discount": { category: "Billing", priority: "low" },
  // IT keywords
  "server": { category: "IT", priority: "high" },
  "crash": { category: "IT", priority: "high" },
  "error": { category: "IT", priority: "high" },
  "bug": { category: "IT", priority: "high" },
  "slow": { category: "IT", priority: "medium" },
  "login": { category: "IT", priority: "high" },
  "password": { category: "IT", priority: "high" },
  "network": { category: "IT", priority: "high" },
  "wifi": { category: "IT", priority: "medium" },
  "software": { category: "IT", priority: "medium" },
  "install": { category: "IT", priority: "medium" },
  "update": { category: "IT", priority: "low" },
  "access": { category: "IT", priority: "high" },
  "permission": { category: "IT", priority: "medium" },
  // Complaint keywords
  "complaint": { category: "Complaint", priority: "high" },
  "rude": { category: "Complaint", priority: "high" },
  "worst": { category: "Complaint", priority: "high" },
  "terrible": { category: "Complaint", priority: "high" },
  "angry": { category: "Complaint", priority: "high" },
  "frustrated": { category: "Complaint", priority: "high" },
  "disappointed": { category: "Complaint", priority: "medium" },
  "unacceptable": { category: "Complaint", priority: "high" },
  "poor": { category: "Complaint", priority: "medium" },
  "bad": { category: "Complaint", priority: "medium" },
  "failed": { category: "Billing", priority: "high" },
  "not working": { category: "IT", priority: "high" },
  "down": { category: "IT", priority: "high" },
  "broken": { category: "IT", priority: "high" },
  "urgent": { category: "General", priority: "high" },
  "asap": { category: "General", priority: "high" },
  "help": { category: "General", priority: "medium" },
};

export interface SmartSuggestion {
  category: string;
  priority: string;
  confidence: number;
  matchedKeywords: string[];
}

export function analyzeTicketContent(title: string, description: string): SmartSuggestion {
  const text = `${title} ${description}`.toLowerCase();
  const matchedKeywords: string[] = [];
  const scores: Record<string, { category: string; priority: string; count: number }> = {};

  for (const [keyword, mapping] of Object.entries(KEYWORD_MAP)) {
    if (text.includes(keyword)) {
      matchedKeywords.push(keyword);
      const key = mapping.category;
      if (!scores[key]) scores[key] = { ...mapping, count: 0 };
      scores[key].count++;
      // Upgrade priority if higher match found
      if (mapping.priority === "high") scores[key].priority = "high";
    }
  }

  if (matchedKeywords.length === 0) {
    return { category: "General", priority: "medium", confidence: 0, matchedKeywords: [] };
  }

  const best = Object.values(scores).sort((a, b) => b.count - a.count)[0];
  const confidence = Math.min(matchedKeywords.length / 3, 1);

  return {
    category: best.category,
    priority: best.priority,
    confidence,
    matchedKeywords,
  };
}

export function findDuplicates(title: string, existingTickets: { id: string; title: string; status: string }[]): { id: string; title: string; similarity: number }[] {
  const words = new Set(title.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
  if (words.size === 0) return [];

  return existingTickets
    .filter((t) => t.status !== "closed")
    .map((t) => {
      const tWords = new Set(t.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3));
      const intersection = [...words].filter((w) => tWords.has(w)).length;
      const similarity = intersection / Math.max(words.size, tWords.size);
      return { id: t.id, title: t.title, similarity };
    })
    .filter((t) => t.similarity > 0.4)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3);
}
