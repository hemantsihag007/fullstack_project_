import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, AlertTriangle, CheckCircle2, Clock, TrendingUp, Users, Ticket, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

export default function AdminDashboard() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i); }, []);

  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [tickets, users, logs] = await Promise.all([
        supabase.from("tickets").select("*"),
        supabase.from("user_roles").select("role"),
        supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(15),
      ]);
      return { tickets: tickets.data || [], users: users.data || [], logs: logs.data || [] };
    },
    refetchInterval: 5000,
  });

  const tickets = stats?.tickets || [];
  const open = tickets.filter((t: any) => t.status === "open").length;
  const inProgress = tickets.filter((t: any) => t.status === "in_progress").length;
  const resolved = tickets.filter((t: any) => t.status === "resolved").length;
  const high = tickets.filter((t: any) => t.priority === "high" && t.status !== "resolved").length;
  const breached = tickets.filter((t: any) => t.sla_deadline && new Date(t.sla_deadline) < now && t.status !== "resolved").length;
  const agents = (stats?.users || []).filter((u: any) => u.role === "support_agent").length;

  const metrics = [
    { label: "Open Tickets", value: open, icon: Ticket, color: "from-blue-500 to-cyan-500", trend: "+12%" },
    { label: "Active Agents", value: agents, icon: Users, color: "from-emerald-500 to-teal-500", trend: "Online" },
    { label: "SLA Breached", value: breached, icon: AlertTriangle, color: "from-red-500 to-orange-500", trend: "Critical" },
    { label: "Resolved Today", value: resolved, icon: CheckCircle2, color: "from-purple-500 to-pink-500", trend: "+8%" },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Control Center</h1>
        <p className="text-sm text-slate-400 mt-1">Real-time operational intelligence • {now.toLocaleTimeString()}</p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <Card key={m.label} className="p-5 bg-slate-900/50 border-slate-800 hover:border-slate-700 transition-all hover:-translate-y-0.5">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${m.color} flex items-center justify-center shadow-lg`}>
                <m.icon className="w-5 h-5 text-white" />
              </div>
              <Badge variant="outline" className="text-[10px] bg-slate-800 border-slate-700">{m.trend}</Badge>
            </div>
            <p className="text-3xl font-bold text-white">{m.value}</p>
            <p className="text-xs text-slate-400 mt-1">{m.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* SLA Health */}
        <Card className="p-5 bg-slate-900/50 border-slate-800 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold flex items-center gap-2"><Activity className="w-4 h-4 text-emerald-400" />SLA Health Indicators</h3>
            <Badge className="bg-emerald-500/20 text-emerald-400 border-0">Live</Badge>
          </div>
          <div className="space-y-3">
            {[
              { label: "Open", count: open, total: tickets.length, color: "bg-blue-500" },
              { label: "In Progress", count: inProgress, total: tickets.length, color: "bg-amber-500" },
              { label: "Resolved", count: resolved, total: tickets.length, color: "bg-emerald-500" },
              { label: "High Priority", count: high, total: tickets.length, color: "bg-red-500" },
            ].map((r) => {
              const pct = tickets.length ? (r.count / tickets.length) * 100 : 0;
              return (
                <div key={r.label}>
                  <div className="flex justify-between text-xs mb-1.5"><span className="text-slate-300">{r.label}</span><span className="text-slate-500">{r.count} / {tickets.length}</span></div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full ${r.color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Emergency Widget */}
        <Card className="p-5 bg-gradient-to-br from-red-950/40 to-orange-950/20 border-red-900/40">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold flex items-center gap-2"><Zap className="w-4 h-4 text-red-400" />Emergency Alerts</h3>
            <Badge className="bg-red-500/20 text-red-400 border-0 animate-pulse">{high} ACTIVE</Badge>
          </div>
          <p className="text-4xl font-bold text-red-400 mb-1">{high}</p>
          <p className="text-xs text-slate-400">High-priority emergencies requiring response</p>
          <Link to="/admin/emergency" className="mt-3 inline-block text-xs text-red-300 hover:text-red-200 underline underline-offset-2">View Emergency Hub →</Link>
        </Card>
      </div>

      {/* Live Activity Feed */}
      <Card className="p-5 bg-slate-900/50 border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2"><Clock className="w-4 h-4 text-blue-400" />Live Activity Feed</h3>
          <Badge variant="outline" className="text-[10px] bg-slate-800 border-slate-700">Auto-refresh: 5s</Badge>
        </div>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {stats?.logs?.length ? stats.logs.map((log: any) => (
            <div key={log.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-800/40 transition-colors">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-200 truncate">{log.action}</p>
                <p className="text-[10px] text-slate-500">{log.entity_type} • {new Date(log.created_at).toLocaleString()}</p>
              </div>
            </div>
          )) : <p className="text-sm text-slate-500 text-center py-8">No activity yet</p>}
        </div>
      </Card>
    </div>
  );
}
