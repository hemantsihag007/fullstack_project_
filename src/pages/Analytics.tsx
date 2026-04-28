import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip as RTooltip } from "recharts";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, Legend,
} from "recharts";
import { format, subDays, eachDayOfInterval, getHours } from "date-fns";
import { useState } from "react";
import { TrendingUp, Clock, CheckCircle, AlertTriangle, Users, Ticket, Timer, Flame } from "lucide-react";

const COLORS = ["hsl(220, 70%, 45%)", "hsl(25, 95%, 53%)", "hsl(142, 76%, 36%)", "hsl(0, 84%, 60%)"];
const HEATMAP_COLORS = ["hsl(var(--muted))", "hsl(220, 70%, 80%)", "hsl(220, 70%, 60%)", "hsl(25, 95%, 53%)", "hsl(0, 84%, 60%)"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, "0")}:00`);

export default function AnalyticsPage() {
  const [range, setRange] = useState("7");
  const { isAdmin, isAgent } = useAuth();

  const { data: tickets = [] } = useQuery({
    queryKey: ["analytics-tickets"],
    queryFn: async () => {
      const { data } = await supabase.from("tickets").select("*");
      return data || [];
    },
  });

  const { data: agentPerformance = [] } = useQuery({
    queryKey: ["analytics-agents", tickets.length],
    queryFn: async () => {
      const { data: agents } = await supabase.from("user_roles").select("user_id, profiles:user_id(full_name)").in("role", ["support_agent", "admin"]);
      if (!agents) return [];
      return agents.map((a: any) => {
        const assigned = tickets.filter((t) => t.assigned_agent === a.user_id);
        const resolved = assigned.filter((t) => t.status === "resolved" || t.status === "closed");
        const avgTime = resolved.length > 0 ? Math.round(resolved.reduce((s, t) => s + (t.resolution_time_minutes || 0), 0) / resolved.length) : 0;
        return { name: a.profiles?.full_name || "Agent", assigned: assigned.length, resolved: resolved.length, avgTime };
      });
    },
    enabled: (isAdmin || isAgent) && tickets.length > 0,
  });

  const { data: feedbackData = [] } = useQuery({
    queryKey: ["analytics-feedback"],
    queryFn: async () => {
      const { data } = await supabase.from("ticket_feedback").select("rating");
      return data || [];
    },
  });

  const days = eachDayOfInterval({ start: subDays(new Date(), parseInt(range) - 1), end: new Date() });
  const ticketsPerDay = days.map((d) => ({
    date: format(d, "MMM dd"),
    created: tickets.filter((t) => t.created_at.startsWith(format(d, "yyyy-MM-dd"))).length,
    resolved: tickets.filter((t) => t.resolved_at && t.resolved_at.startsWith(format(d, "yyyy-MM-dd"))).length,
  }));

  const categoryData = ["IT", "Billing", "Complaint", "General"].map((cat) => ({
    name: cat, value: tickets.filter((t) => t.category === cat).length,
  }));

  const priorityData = ["low", "medium", "high"].map((p) => ({
    name: p.charAt(0).toUpperCase() + p.slice(1),
    value: tickets.filter((t) => t.priority === p).length,
  }));

  const resolvedTickets = tickets.filter((t) => t.resolution_time_minutes);
  const avgResolution = resolvedTickets.length > 0 ? Math.round(resolvedTickets.reduce((s, t) => s + (t.resolution_time_minutes || 0), 0) / resolvedTickets.length) : 0;

  const statusData = ["open", "in_progress", "resolved", "closed"].map((s) => ({
    name: s.replace("_", " "), value: tickets.filter((t) => t.status === s).length,
  }));

  const avgRating = feedbackData.length > 0 ? (feedbackData.reduce((s, f) => s + f.rating, 0) / feedbackData.length).toFixed(1) : "N/A";

  const overdueCount = tickets.filter((t) => t.sla_deadline && new Date(t.sla_deadline) < new Date() && t.status !== "resolved" && t.status !== "closed").length;
  const slaTickets = tickets.filter((t) => t.sla_deadline);
  const slaComplianceRate = slaTickets.length > 0 ? Math.round(((slaTickets.length - overdueCount) / slaTickets.length) * 100) : 100;

  // Heatmap data
  const heatmapData: { day: string; hour: string; count: number }[] = [];
  DAYS.forEach((day, dayIdx) => {
    HOURS.forEach((hour, hourIdx) => {
      const count = tickets.filter((t) => {
        const d = new Date(t.created_at);
        return d.getDay() === (dayIdx === 6 ? 0 : dayIdx + 1) && getHours(d) === hourIdx;
      }).length;
      heatmapData.push({ day, hour, count });
    });
  });
  const maxHeatVal = Math.max(1, ...heatmapData.map((h) => h.count));

  // Tickets per agent bar data
  const agentBarData = agentPerformance.map((a: any) => ({
    name: a.name.split(" ")[0],
    assigned: a.assigned,
    resolved: a.resolved,
  }));

  const stats = [
    { label: "Total Tickets", value: tickets.length, icon: Ticket, color: "text-primary", bg: "bg-primary/10" },
    { label: "Avg Resolution", value: `${avgResolution}m`, icon: Clock, color: "text-info", bg: "bg-info/10" },
    { label: "Resolution Rate", value: `${tickets.length ? Math.round((resolvedTickets.length / tickets.length) * 100) : 0}%`, icon: CheckCircle, color: "text-success", bg: "bg-success/10" },
    { label: "SLA Compliance", value: `${slaComplianceRate}%`, icon: Timer, color: slaComplianceRate < 80 ? "text-destructive" : "text-success", bg: slaComplianceRate < 80 ? "bg-destructive/10" : "bg-success/10" },
    { label: "Overdue", value: overdueCount, icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/10" },
    { label: "Avg Rating", value: avgRating, icon: TrendingUp, color: "text-secondary", bg: "bg-secondary/10" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-muted-foreground text-sm">Ticket insights, performance metrics & heatmaps</p>
        </div>
        <Select value={range} onValueChange={setRange}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="14">Last 14 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((s) => (
          <Card key={s.label} className="glass-card hover:shadow-md transition-all hover:-translate-y-0.5">
            <CardContent className="p-4 text-center">
              <div className={`mx-auto w-10 h-10 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Tickets Over Time</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={ticketsPerDay}>
                <defs>
                  <linearGradient id="analyticsCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="analyticsResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Legend />
                <Area type="monotone" dataKey="created" stroke="hsl(var(--primary))" fill="url(#analyticsCreated)" strokeWidth={2} name="Created" />
                <Area type="monotone" dataKey="resolved" stroke="hsl(var(--success))" fill="url(#analyticsResolved)" strokeWidth={2} name="Resolved" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">Category Distribution</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3} label={({ name, value }) => value > 0 ? `${name}: ${value}` : ""}>
                  {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">By Priority</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={priorityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  <Cell fill="hsl(var(--success))" />
                  <Cell fill="hsl(var(--warning))" />
                  <Cell fill="hsl(var(--destructive))" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader><CardTitle className="text-base">By Status</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={statusData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" width={80} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Peak Issue Heatmap */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Flame className="w-4 h-4 text-secondary" /> Peak Issue Times (Heatmap)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="min-w-[700px]">
              <div className="flex gap-0.5">
                <div className="w-10" />
                {HOURS.filter((_, i) => i % 3 === 0).map((h) => (
                  <div key={h} className="flex-1 text-center text-[9px] text-muted-foreground">{h}</div>
                ))}
              </div>
              {DAYS.map((day) => (
                <div key={day} className="flex gap-0.5 mb-0.5">
                  <div className="w-10 text-xs text-muted-foreground flex items-center">{day}</div>
                  {HOURS.map((hour) => {
                    const cell = heatmapData.find((h) => h.day === day && h.hour === hour);
                    const count = cell?.count || 0;
                    const intensity = maxHeatVal > 0 ? Math.min(4, Math.floor((count / maxHeatVal) * 4)) : 0;
                    return (
                      <div
                        key={`${day}-${hour}`}
                        className="flex-1 aspect-square rounded-sm transition-colors cursor-pointer hover:ring-1 hover:ring-primary/50"
                        style={{ backgroundColor: HEATMAP_COLORS[intensity], minWidth: 14, minHeight: 14 }}
                        title={`${day} ${hour}: ${count} ticket(s)`}
                      />
                    );
                  })}
                </div>
              ))}
              <div className="flex items-center gap-2 mt-3 justify-end">
                <span className="text-[10px] text-muted-foreground">Less</span>
                {HEATMAP_COLORS.map((c, i) => (
                  <div key={i} className="w-3 h-3 rounded-sm" style={{ backgroundColor: c }} />
                ))}
                <span className="text-[10px] text-muted-foreground">More</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Agent Performance */}
      {(isAdmin || isAgent) && agentPerformance.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="glass-card">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Users className="w-4 h-4" /> Tickets per Agent</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={agentBarData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Legend />
                  <Bar dataKey="assigned" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Assigned" />
                  <Bar dataKey="resolved" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} name="Resolved" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Users className="w-4 h-4" /> Agent Details</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-5">
                {agentPerformance.map((agent: any) => (
                  <div key={agent.name} className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                      {agent.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium truncate">{agent.name}</p>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{agent.assigned} assigned</span>
                          <span className="text-success">{agent.resolved} resolved</span>
                          <span>{agent.avgTime}m avg</span>
                        </div>
                      </div>
                      <Progress value={agent.assigned > 0 ? (agent.resolved / agent.assigned) * 100 : 0} className="h-2" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
