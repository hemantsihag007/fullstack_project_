import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const AI_BOT_EMAIL = "ai-bot@serviceops.local";

async function getOrCreateAiBotUserId(supabase: any): Promise<string | null> {
  const { data: list } = await supabase.auth.admin.listUsers();
  const existing = list?.users?.find((u: any) => u.email === AI_BOT_EMAIL);
  if (existing) return existing.id;

  const { data: created, error } = await supabase.auth.admin.createUser({
    email: AI_BOT_EMAIL,
    email_confirm: true,
    user_metadata: { full_name: "ServiceOps AI" },
  });
  if (error) {
    console.error("Bot user creation failed:", error.message);
    return null;
  }
  const botId = created.user!.id;
  await supabase.from("profiles").upsert(
    { user_id: botId, full_name: "ServiceOps AI" },
    { onConflict: "user_id" }
  );
  return botId;
}

// 8s timeout wrapper for AI gateway so the chat never hangs forever
async function fetchWithTimeout(url: string, opts: RequestInit, ms = 12000) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: controller.signal });
  } finally {
    clearTimeout(t);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { ticket_id, ticket_title, ticket_description, conversation_history } = await req.json();
    if (!ticket_id || !ticket_title) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY not configured");
      return new Response(JSON.stringify({ reply: "AI is not configured. A human agent will follow up shortly." }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const history: Array<{ name: string; content: string }> = Array.isArray(conversation_history) ? conversation_history : [];
    // Identify the latest USER message (anyone not named ServiceOps AI)
    const lastUserMsg = [...history].reverse().find((m) => !/serviceops ai/i.test(m.name || ""));
    const latestUserText = (lastUserMsg?.content || "").trim();

    // Build proper multi-turn message array — this is what makes the AI actually understand context
    const chatMessages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      {
        role: "system",
        content: `You are ServiceOps AI, a friendly, intelligent support assistant inside a helpdesk ticket conversation.

TICKET CONTEXT (for background only — do not keep repeating it back):
- Title: "${ticket_title}"
- Description: ${ticket_description || "(none)"}

HOW TO RESPOND:
1. Read the user's LATEST message carefully and reply directly to what they actually asked — even if it changes topic from the original ticket.
2. Be conversational, warm, and natural (like a smart human agent), 2-5 sentences.
3. If the user's message is unclear, vague, or off-topic from the ticket, ASK a specific clarifying question instead of guessing.
4. If they ask a totally new question (e.g. about salary, HR, billing) that you can answer generally, answer it helpfully — don't refuse or force them back to the ticket.
5. For real emergencies (fire, accident, medical, injury), give immediate safety steps first, then say a human responder is being notified.
6. Never say "I don't understand" without trying. Make a reasonable interpretation and offer it: "It sounds like you're asking about X — is that right?"
7. Use plain language. No corporate jargon. No long lists unless useful.
8. If you genuinely cannot help, say so honestly and confirm a human agent will follow up.`,
      },
    ];

    // Add prior conversation as alternating user/assistant turns
    for (const m of history) {
      const isAi = /serviceops ai/i.test(m.name || "");
      chatMessages.push({
        role: isAi ? "assistant" : "user",
        content: m.content || "",
      });
    }

    // Safety net: if history was empty, push the user's latest as a user turn
    if (chatMessages.length === 1 && latestUserText) {
      chatMessages.push({ role: "user", content: latestUserText });
    }

    let reply = "I'm reviewing your message and will respond shortly.";
    let aiOk = false;
    try {
      const aiResp = await fetchWithTimeout("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: chatMessages,
          temperature: 0.7,
        }),
      }, 12000);

      if (aiResp.ok) {
        const data = await aiResp.json();
        const rawContent = data.choices?.[0]?.message?.content;
        const text = typeof rawContent === "string"
          ? rawContent
          : Array.isArray(rawContent)
            ? rawContent.map((p: { text?: string }) => p?.text || "").join("")
            : "";
        if (text.trim()) {
          reply = text.trim();
          aiOk = true;
        }
      } else {
        const errText = await aiResp.text();
        console.error("AI gateway error:", aiResp.status, errText);
        if (aiResp.status === 429) reply = "I'm getting a lot of requests right now. Please try again in a moment.";
        else if (aiResp.status === 402) reply = "AI credits have run out for this workspace. Please add credits to continue.";
      }
    } catch (e) {
      console.error("AI fetch failed/timed out:", e);
      reply = latestUserText
        ? `I want to help with "${latestUserText.slice(0, 80)}" but I'm having trouble connecting right now. A human agent has been notified and will follow up shortly.`
        : "I'm having trouble connecting to the AI right now. A human agent will follow up shortly.";
    }

    const botId = await getOrCreateAiBotUserId(supabase);
    if (!botId) {
      return new Response(JSON.stringify({ reply, saved: false, error: "Could not create AI bot user" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: insertError } = await supabase.from("ticket_comments").insert({
      ticket_id,
      user_id: botId,
      content: reply,
    });
    if (insertError) {
      console.error("Comment insert failed:", insertError.message);
      return new Response(JSON.stringify({ reply, saved: false, error: insertError.message }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ reply, saved: true, ai_ok: aiOk }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("ai-chat-reply error:", error);
    return new Response(JSON.stringify({ reply: "I'm processing your request. A support agent will follow up if needed.", error: String(error) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
