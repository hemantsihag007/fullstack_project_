import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { analyzeTicketContent } from "@/hooks/useSmartTicket";

export interface EmergencyDecision {
  recommended_team: string;
  estimated_response_time: string;
  severity_score: number;
  action_plan: string[];
  resources_needed: string[];
}

export function useAiAssist() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getFallbackResult = (title: string, description: string, type: "suggest" | "summary" | "analyze" | "emergency_decision") => {
    const smart = analyzeTicketContent(title, description);
    const cleanDescription = description.replace(/\s+/g, " ").trim();

    if (type === "summary") {
      return `${title}: ${cleanDescription.slice(0, 110)}${cleanDescription.length > 110 ? "…" : ""}`;
    }

    if (type === "analyze") {
      return JSON.stringify({
        category: smart.category,
        priority: smart.priority,
        reasoning: smart.matchedKeywords.length
          ? `Used smart keyword detection with: ${smart.matchedKeywords.join(", ")}.`
          : "Used built-in smart fallback because the AI response could not be parsed.",
      });
    }

    if (type === "emergency_decision") {
      const severityScore = smart.priority === "high" ? 8 : smart.priority === "medium" ? 5 : 3;
      return JSON.stringify({
        recommended_team: smart.category === "IT" ? "IT Support" : smart.category === "Billing" ? "Billing Support" : "General Support",
        estimated_response_time: smart.priority === "high" ? "5-10 minutes" : "15-30 minutes",
        severity_score: severityScore,
        action_plan: [
          "Review the request details and assess severity.",
          "Assign to the nearest available team.",
          "Establish communication with the requester.",
          "Document all actions for the audit trail.",
        ],
        resources_needed: ["Primary response agent", "Team lead notification"],
      });
    }

    return smart.matchedKeywords.length
      ? `Recommended next step: verify the issue around ${smart.matchedKeywords[0]}, collect any screenshots or error details, and update the requester with the next action.`
      : "Recommended next step: confirm the exact impact, gather the latest details from the requester, and respond with the most likely resolution path.";
  };

  const callAi = async (title: string, description: string, type: "suggest" | "summary" | "analyze" | "emergency_decision"): Promise<string | null> => {
    setLoading(true);
    setError(null);
    try {
      // Hard 15s client-side timeout so the UI never gets stuck on "Analyzing..."
      const result = await Promise.race<string | null>([
        (async () => {
          const { data, error: fnError } = await supabase.functions.invoke("ai-ticket-assist", {
            body: { title, description, type },
          });
          if (fnError) throw fnError;
          if (data?.error) throw new Error(data.error);
          return data?.result || getFallbackResult(title, description, type);
        })(),
        new Promise<string | null>((resolve) => setTimeout(() => resolve(getFallbackResult(title, description, type)), 15000)),
      ]);
      return result;
    } catch (e: any) {
      setError(e.message || "AI service unavailable");
      return getFallbackResult(title, description, type);
    } finally {
      setLoading(false);
    }
  };

  const getSuggestion = (title: string, desc: string) => callAi(title, desc, "suggest");
  const getSummary = (title: string, desc: string) => callAi(title, desc, "summary");
  const getAnalysis = async (title: string, desc: string) => {
    const result = await callAi(title, desc, "analyze");
    if (!result) return null;
    try {
      const cleaned = result.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      return JSON.parse(cleaned) as { category: string; priority: string; reasoning: string };
    } catch {
      return null;
    }
  };
  const getEmergencyDecision = async (title: string, desc: string): Promise<EmergencyDecision | null> => {
    const result = await callAi(title, desc, "emergency_decision");
    if (!result) return null;
    try {
      const cleaned = result.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      return JSON.parse(cleaned) as EmergencyDecision;
    } catch {
      return null;
    }
  };

  return { getSuggestion, getSummary, getAnalysis, getEmergencyDecision, loading, error };
}
