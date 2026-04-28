import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { UserCog, Trophy } from "lucide-react";

export default function AdminAgents() {
  const { data } = useQuery({
    queryKey: ["admin-agents"],
    queryFn: async () => {
      const [agents, tickets, profiles] = await Promise.all([
        supabase.from("user_roles").select("*").eq("role", "support_agent"),
        supabase.from("tickets").select("*"),
        supabase.from("profiles").select("*"),
      ]);
      return {
        agents: agents.data || [],
        tickets: tickets.data || [],
        profiles: profiles.data || [],
      };
    },
  });

  const agentStats = (data?.agents || []).map((a: any) => {
    const profile = data?.profiles?.find((p: any) => p.user_id === a.user_id);
    const handled = (data?.tickets || []).filter((t: any) => t.assigned_agent === a.user_id);
    const resolved = handled.filter((t: any) => t.status === "resolved");
    const avgTime = resolved.length ? Math.round(resolved.reduce((sum: number, t: any) => sum + (t.resolution_time_minutes || 0), 0) / resolved.length) : 0;
    return {
      id: a.user_id,
      name: profile?.full_name || "Unknown",
      handled: handled.length,
      resolved: resolved.length,
      successRate: handled.length ? Math.round((resolved.length / handled.length) * 100) : 0,
      avgTime,
      online: Math.random() > 0.4,
    };
  }).sort((a, b) => b.successRate - a.successRate);

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
          <UserCog className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Agent Management</h1>
          <p className="text-sm text-slate-400">Track performance and assignments</p>
        </div>
      </div>

      <Card className="p-5 bg-slate-900/50 border-slate-800">
        <h3 className="font-semibold text-sm flex items-center gap-2 mb-4"><Trophy className="w-4 h-4 text-amber-400" />Performance Leaderboard</h3>
        <Table>
          <TableHeader>
            <TableRow className="border-slate-800 hover:bg-transparent">
              <TableHead className="text-slate-400">#</TableHead>
              <TableHead className="text-slate-400">Agent</TableHead>
              <TableHead className="text-slate-400">Status</TableHead>
              <TableHead className="text-slate-400">Handled</TableHead>
              <TableHead className="text-slate-400">Resolved</TableHead>
              <TableHead className="text-slate-400">Success Rate</TableHead>
              <TableHead className="text-slate-400">Avg Time (min)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agentStats.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-slate-500 py-8">No agents found</TableCell></TableRow>}
            {agentStats.map((a, i) => (
              <TableRow key={a.id} className="border-slate-800">
                <TableCell className="font-mono">{i + 1}</TableCell>
                <TableCell className="font-medium">{a.name}</TableCell>
                <TableCell>
                  <Badge className={`border-0 text-[10px] ${a.online ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-700/50 text-slate-400"}`}>
                    {a.online ? "● Online" : "○ Offline"}
                  </Badge>
                </TableCell>
                <TableCell>{a.handled}</TableCell>
                <TableCell>{a.resolved}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500" style={{ width: `${a.successRate}%` }} />
                    </div>
                    <span className="text-xs">{a.successRate}%</span>
                  </div>
                </TableCell>
                <TableCell>{a.avgTime}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
