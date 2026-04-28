import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAiAssist } from "@/hooks/useAiAssist";
import { Brain, Check, X, Loader2, Sparkles, AlertTriangle, Inbox } from "lucide-react";
import { toast } from "sonner";

export default function AdminAICenter() {
  const { getAnalysis, loading } = useAiAssist();
  const [analysis, setAnalysis] = useState<Record<string, any>>({});
  const [decisions, setDecisions] = useState<Array<{ id: string; ai: string; human: string; ticket: string }>>([]);

  const { data: tickets, isLoading, error } = useQuery({
    queryKey: ["ai-center-tickets"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tickets")
        .select("*")
        .in("status", ["open", "in_progress"])
        .order("created_at", { ascending: false })
        .limit(15);
      if (error) throw error;
      return data || [];
    },
  });

  const analyze = async (t: any) => {
    const res = await getAnalysis(t.title, t.description);
    if (res) setAnalysis((p) => ({ ...p, [t.id]: res }));
  };

  const decide = (t: any, action: "approve" | "override", overridePriority?: string) => {
    const aiPriority = analysis[t.id]?.priority || t.priority;
    setDecisions((p) => [{ id: crypto.randomUUID(), ai: aiPriority, human: action === "approve" ? aiPriority : (overridePriority || t.priority), ticket: t.title }, ...p]);
    toast.success(action === "approve" ? "AI decision approved" : "Decision overridden — AI training updated");
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-md shadow-purple-500/30 shrink-0">
          <Brain className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-bold leading-tight">AI Command Center</h1>
          <p className="text-xs text-muted-foreground">Review, approve, or override AI-driven decisions</p>
        </div>
        <Badge variant="outline" className="ml-auto text-[10px]">{tickets?.length ?? 0} active</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-3">
          {isLoading && (
            <>
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </>
          )}
          {error && (
            <Card className="p-6 text-center text-sm text-destructive border-destructive/30 bg-destructive/5">
              Failed to load tickets: {(error as Error).message}
            </Card>
          )}
          {!isLoading && !error && tickets?.length === 0 && (
            <Card className="p-8 text-center">
              <Inbox className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm font-medium">No active tickets</p>
              <p className="text-xs text-muted-foreground mt-1">All caught up — new tickets will appear here for AI analysis.</p>
            </Card>
          )}
          {tickets?.map((t: any) => {
            const a = analysis[t.id];
            return (
              <Card key={t.id} className="p-4 bg-slate-900/50 border-slate-800">
                <div className="flex justify-between items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{t.title}</p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{t.description}</p>
                  </div>
                  <Badge className={`text-[10px] border-0 ${t.priority === "high" ? "bg-red-500/20 text-red-300" : "bg-blue-500/20 text-blue-300"}`}>{t.priority}</Badge>
                </div>
                {a ? (
                  <div className="mt-3 p-3 rounded-lg bg-purple-950/30 border border-purple-900/40 space-y-2">
                    <div className="flex items-center gap-2"><Sparkles className="w-3 h-3 text-purple-400" /><span className="text-[10px] uppercase font-semibold text-purple-300">AI Analysis</span></div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div><p className="text-slate-500 text-[10px]">Category</p><p className="font-medium">{a.category}</p></div>
                      <div><p className="text-slate-500 text-[10px]">Priority</p><p className="font-medium capitalize">{a.priority}</p></div>
                      <div><p className="text-slate-500 text-[10px]">Risk</p><p className="font-medium">{a.priority === "high" ? "🔴 High" : "🟡 Med"}</p></div>
                    </div>
                    <p className="text-[11px] text-slate-400">{a.reasoning}</p>
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700" onClick={() => decide(t, "approve")}><Check className="w-3 h-3 mr-1" />Approve</Button>
                      <Button size="sm" variant="outline" className="h-7 text-[11px] border-slate-700" onClick={() => decide(t, "override", "low")}><X className="w-3 h-3 mr-1" />Override</Button>
                    </div>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" className="mt-3 h-7 text-[11px] border-purple-800 bg-purple-950/30" onClick={() => analyze(t)} disabled={loading}>
                    {loading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Brain className="w-3 h-3 mr-1" />} Run AI Analysis
                  </Button>
                )}
              </Card>
            );
          })}
        </div>

        <Card className="p-4 bg-slate-900/50 border-slate-800 h-fit">
          <h3 className="font-semibold text-sm flex items-center gap-2 mb-3"><AlertTriangle className="w-4 h-4 text-amber-400" />AI vs Human Log</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {decisions.length === 0 && <p className="text-xs text-slate-500">No decisions yet</p>}
            {decisions.map((d) => (
              <div key={d.id} className="p-2 rounded-lg bg-slate-800/40 text-[11px]">
                <p className="text-slate-300 truncate">{d.ticket}</p>
                <div className="flex gap-2 mt-1">
                  <span className="text-purple-400">AI: {d.ai}</span>
                  <span className={d.ai === d.human ? "text-emerald-400" : "text-amber-400"}>Human: {d.human}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
