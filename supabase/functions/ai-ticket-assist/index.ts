import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

type AssistType = "suggest" | "summary" | "analyze" | "emergency_decision";

const keywordMap: Record<string, { category: string; priority: "low" | "medium" | "high"; suggestion: string; team: string }> = {
  fire: { category: "General", priority: "high", suggestion: "Dispatch fire brigade immediately. Evacuate the area and ensure water supply access.", team: "Fire Brigade" },
  accident: { category: "General", priority: "high", suggestion: "Send ambulance and traffic control. Secure the accident scene and assist injured.", team: "Ambulance + Traffic Police" },
  flood: { category: "General", priority: "high", suggestion: "Deploy rescue boats and evacuate low-lying areas. Set up relief shelters.", team: "Disaster Response Unit" },
  earthquake: { category: "General", priority: "high", suggestion: "Activate all emergency units. Begin search and rescue operations immediately.", team: "All Emergency Units" },
  medical: { category: "General", priority: "high", suggestion: "Dispatch nearest ambulance. Prepare hospital ER for incoming patient.", team: "Medical Emergency Team" },
  robbery: { category: "Complaint", priority: "high", suggestion: "Alert police patrol units. Secure the area and collect witness statements.", team: "Police Rapid Response" },
  payment: { category: "Billing", priority: "high", suggestion: "Check the payment method, billing status, and any recent failed transactions.", team: "Billing Support" },
  invoice: { category: "Billing", priority: "medium", suggestion: "Review the invoice details, verify charges, and confirm the billing cycle.", team: "Billing Support" },
  refund: { category: "Billing", priority: "high", suggestion: "Review the original charge, refund policy, and transaction status.", team: "Billing Support" },
  error: { category: "IT", priority: "high", suggestion: "Capture the exact error, reproduce the issue, and verify logs and permissions.", team: "IT Support" },
  login: { category: "IT", priority: "high", suggestion: "Verify account credentials, reset the password if needed.", team: "IT Support" },
  password: { category: "IT", priority: "high", suggestion: "Confirm the reset flow works, verify email delivery.", team: "IT Support" },
  network: { category: "IT", priority: "high", suggestion: "Check connectivity, VPN status, and any firewall or DNS issues.", team: "Network Team" },
  bug: { category: "IT", priority: "high", suggestion: "Collect reproduction steps, affected screens, and logs.", team: "Engineering" },
  complaint: { category: "Complaint", priority: "high", suggestion: "Acknowledge the concern, gather incident details, and escalate.", team: "Customer Relations" },
  slow: { category: "IT", priority: "medium", suggestion: "Check performance bottlenecks and recent traffic spikes.", team: "IT Support" },
  urgent: { category: "General", priority: "high", suggestion: "Escalate immediately to the on-call team lead.", team: "On-Call Team" },
  crash: { category: "IT", priority: "high", suggestion: "Collect crash logs, check system resources, and attempt restart.", team: "Engineering" },
  help: { category: "General", priority: "medium", suggestion: "Review the request details and assign to the appropriate team.", team: "General Support" },
};

function getFallback(title: string, description: string, type: AssistType) {
  const text = `${title} ${description}`.toLowerCase();
  const matched = Object.entries(keywordMap).find(([keyword]) => text.includes(keyword));
  const category = matched?.[1].category ?? "General";
  const priority = matched?.[1].priority ?? "medium";
  const suggestion = matched?.[1].suggestion ?? "Review the issue details and respond with the next action.";
  const team = matched?.[1].team ?? "General Support";
  const compactDescription = description.replace(/\s+/g, " ").trim();
  const summary = compactDescription
    ? `${title}: ${compactDescription.slice(0, 110)}${compactDescription.length > 110 ? "…" : ""}`
    : title;

  if (type === "summary") return summary;
  if (type === "analyze") {
    return JSON.stringify({
      category,
      priority,
      reasoning: matched
        ? `Matched keywords like "${matched[0]}" and classified using smart rules.`
        : "No strong keyword match, classified with default fallback.",
    });
  }
  if (type === "emergency_decision") {
    const severityScore = priority === "high" ? 9 : priority === "medium" ? 6 : 3;
    return JSON.stringify({
      recommended_team: team,
      estimated_response_time: priority === "high" ? "5-10 minutes" : priority === "medium" ? "15-30 minutes" : "30-60 minutes",
      severity_score: severityScore,
      action_plan: [
        suggestion,
        "Notify all relevant team leads immediately.",
        "Set up communication channel with the requester.",
        "Document all actions taken for audit trail.",
      ],
      resources_needed: priority === "high" ? ["Primary response unit", "Backup unit on standby", "Communication coordinator"] : ["Assigned agent", "Team lead notification"],
    });
  }
  return suggestion;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const description = typeof body?.description === "string" ? body.description.trim() : "";
    const type = (["suggest", "summary", "analyze", "emergency_decision"] as const).includes(body?.type) ? body.type as AssistType : "suggest";

    if (!title || !description) {
      return new Response(JSON.stringify({ error: "Title and description are required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const prompts: Record<AssistType, string> = {
      suggest: `You are a helpdesk AI assistant. Given this support ticket, provide a helpful suggested solution in 2-3 sentences. Be specific and actionable.\n\nTitle: ${title}\nDescription: ${description}\n\nRespond with ONLY the suggested solution text, no formatting or labels.`,
      summary: `Summarize this support ticket in one concise sentence (max 20 words).\n\nTitle: ${title}\nDescription: ${description}\n\nRespond with ONLY the summary text.`,
      analyze: `Analyze this support ticket and respond with ONLY valid JSON (no markdown, no code blocks):\n{"category":"IT|Billing|Complaint|General","priority":"low|medium|high","reasoning":"one sentence why"}\n\nTitle: ${title}\nDescription: ${description}`,
      emergency_decision: `You are an emergency response AI system. Analyze this emergency request and respond with ONLY valid JSON (no markdown, no code blocks):
{"recommended_team":"team name","estimated_response_time":"X-Y minutes","severity_score":1-10,"action_plan":["step1","step2","step3","step4"],"resources_needed":["resource1","resource2"]}

Title: ${title}
Description: ${description}

Consider severity, location details, type of emergency, and urgency to recommend the best team, response time, and action plan.`,
    };

    // 12s timeout — the assistant cards must never hang the UI
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    let response: Response;
    try {
      response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: "You are a concise, professional emergency response and helpdesk AI assistant. Always respond exactly in the format requested." },
            { role: "user", content: prompts[type] },
          ],
          temperature: 0.4,
        }),
      });
    } catch (e) {
      console.error("AI gateway fetch failed/timed out:", e);
      clearTimeout(timeoutId);
      return new Response(JSON.stringify({ result: getFallback(title, description, type), fallback: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    clearTimeout(timeoutId);

    if (!response.ok) {
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      return new Response(JSON.stringify({ result: getFallback(title, description, type), fallback: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const rawContent = data.choices?.[0]?.message?.content;
    const content = typeof rawContent === "string"
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent.map((part: { text?: string }) => part?.text || "").join("")
        : "";

    return new Response(JSON.stringify({ result: content || getFallback(title, description, type) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("ai-ticket-assist error:", error);
    return new Response(JSON.stringify({ result: getFallback("Support request", "A fallback response was generated.", "suggest"), fallback: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
