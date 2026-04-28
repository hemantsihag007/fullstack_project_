import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Ticket, Clock, CheckCircle, AlertTriangle, TrendingUp, Users, ArrowUpRight,
  ArrowDownRight, MessageSquare, Timer, Eye,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, Legend,
} from "recharts";
import { format, subDays, differenceInMinutes } from "date-fns";
import { useNavigate } from "react-router-dom";

const COLORS = ["hsl(220, 70%, 45%)", "hsl(25, 95%, 53%)", "hsl(142, 76%, 36%)", "hsl(215, 15%, 47%)"];
const PRIORITY_COLORS = ["hsl(142, 76%, 36%)", "hsl(38, 92%, 50%)", "hsl(0, 84%, 60%)"];

export default function DashboardPage() {
  const { isAdmin, isAgent, user, profile } = useAuth();
  const navigate = useNavigate();

  const { data: tickets = [] } = useQuery({
    queryKey: ["dashboard-tickets"],
    queryFn: async () => {
      const { data } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const { data: agentStats = [] } = useQuery({
    queryKey: ["agent-stats"],
    queryFn: async () => {
      const { data: agents } = await supabase.from("user_roles").select("user_id, profiles:user_id(full_name)").in("role", ["support_agent", "admin"]);
      if (!agents) return [];
      return agents.map((a: any) => {
        const assigned = tickets.filter((t) => t.assigned_agent === a.user_id);
        const resolved = assigned.filter((t) => t.status === "resolved" || t.status === "closed");
        const avgTime = resolved.length > 0
          ? Math.round(resolved.reduce((s, t) => s + (t.resolution_time_minutes || 0), 0) / resolved.length)
          : 0;
        return {
          name: a.profiles?.full_name || "Agent",
          assigned: assigned.length,
          resolved: resolved.length,
          avgTime,
        };
      });
    },
    enabled: (isAdmin || isAgent) && tickets.length > 0,
  });

  const total = tickets.length;
  const open = tickets.filter((t) => t.status === "open").length;
  const inProgress = tickets.filter((t) => t.status === "in_progress").length;
  const resolved = tickets.filter((t) => t.status === "resolved" || t.status === "closed").length;
  const highPriority = tickets.filter((t) => t.priority === "high" && t.status !== "resolved" && t.status !== "closed").length;

  const overdueTickets = tickets.filter(
    (t) => t.sla_deadline && new Date(t.sla_deadline) < new Date() && t.status !== "resolved" && t.status !== "closed"
  );

  // Ticket reply time (avg minutes to first action)
  const resolvedTickets = tickets.filter((t) => t.resolution_time_minutes);
  const avgReplyTime = resolvedTickets.length > 0
    ? Math.round(resolvedTickets.reduce((s, t) => s + (t.resolution_time_minutes || 0), 0) / resolvedTickets.length)
    : 0;

  // Last 7 days trend
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(new Date(), 6 - i);
    const dayStr = format(date, "yyyy-MM-dd");
    const created = tickets.filter((t) => t.created_at.startsWith(dayStr)).length;
    const resolvedDay = tickets.filter((t) => t.resolved_at && t.resolved_at.startsWith(dayStr)).length;
    return { day: format(date, "MMM dd"), created, resolved: resolvedDay };
  });

  const categoryData = ["IT", "Billing", "Complaint", "General"].map((cat) => ({
    name: cat,
    value: tickets.filter((t) => t.category === cat).length,
  }));
  const totalCategoryValue = categoryData.reduce((s, c) => s + c.value, 0);

  const priorityData = [
    { name: "Email", value: tickets.filter((t) => t.category === "IT").length, color: COLORS[0] },
    { name: "Live chat", value: tickets.filter((t) => t.category === "Billing").length, color: COLORS[1] },
    { name: "Messenger", value: tickets.filter((t) => t.category === "Complaint").length, color: COLORS[2] },
    { name: "Contact form", value: tickets.filter((t) => t.category === "General").length, color: COLORS[3] },
  ];

  const recentTickets = tickets.slice(0, 6);

  const statCards = [
    { label: "All tickets", value: total, icon: Ticket, change: "+12%", up: true, color: "text-primary", bg: "bg-primary/10" },
    { label: "Client replies", value: open, icon: MessageSquare, change: `${open}`, up: false, color: "text-info", bg: "bg-info/10" },
    { label: "Staff replies", value: inProgress + resolved, icon: Users, change: `${resolved}`, up: true, color: "text-success", bg: "bg-success/10" },
    { label: "Tickets without reply", value: highPriority, icon: AlertTriangle, change: overdueTickets.length > 0 ? "!" : "0", up: false, color: "text-destructive", bg: "bg-destructive/10" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-sm">Support / <span className="text-foreground font-medium">Support Overview</span></p>
          <h1 className="text-2xl font-bold mt-1">Welcome back, {profile?.full_name || "User"} 👋</h1>
        </div>
        <Button size="sm" onClick={() => navigate("/tickets")} className="gap-1">
          <Ticket className="w-4 h-4" /> + Add New
        </Button>
      </div>

      {/* Stats Cards - 4 column */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className="glass-card hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 group">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{s.label}</p>
                <div className={`p-2 rounded-lg ${s.bg} group-hover:scale-110 transition-transform`}>
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                </div>
              </div>
              <p className="text-3xl font-bold tracking-tight">{s.value.toLocaleString()}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Ticket reply time - large area chart */}
        <Card className="glass-card lg:col-span-3 hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Ticket reply time</CardTitle>
              <Badge variant="outline" className="text-xs font-normal">Last 7 days</Badge>
            </div>
            <p className="text-3xl font-bold mt-1">{avgReplyTime}<span className="text-sm text-muted-foreground ml-1">min avg</span></p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={last7Days}>
                <defs>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                  }}
                />
                <Area type="monotone" dataKey="created" stroke="hsl(var(--primary))" fill="url(#colorCreated)" strokeWidth={2} name="Created" />
                <Area type="monotone" dataKey="resolved" stroke="hsl(var(--success))" fill="url(#colorResolved)" strokeWidth={2} name="Resolved" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Ticket priority - donut chart */}
        <Card className="glass-card lg:col-span-2 hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Ticket priority</CardTitle>
            <p className="text-sm text-muted-foreground">Total active tickets</p>
            <p className="text-2xl font-bold">{total - resolved}</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  dataKey="value"
                  paddingAngle={3}
                >
                  {categoryData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-3 justify-center mt-2">
              {categoryData.map((c, i) => (
                <div key={c.name} className="flex items-center gap-1.5 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                  <span className="text-muted-foreground">{c.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Average tickets bar chart */}
        <Card className="glass-card lg:col-span-3 hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Average tickets created</CardTitle>
              <Button variant="ghost" size="sm" className="text-xs text-primary" onClick={() => navigate("/analytics")}>
                Full View <ArrowUpRight className="w-3 h-3 ml-1" />
              </Button>
            </div>
            <div className="flex items-center gap-6 mt-1">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-success" />
                <span className="text-xs text-muted-foreground">Avg. Ticket Solved</span>
                <span className="text-sm font-bold">{resolved}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-primary" />
                <span className="text-xs text-muted-foreground">Avg. Ticket Created</span>
                <span className="text-sm font-bold">{total}</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={last7Days}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="created" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Created" />
                <Bar dataKey="resolved" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} name="Resolved" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent tickets */}
        <Card className="glass-card lg:col-span-2 hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold">Recent tickets</CardTitle>
              <Button variant="ghost" size="sm" className="text-xs text-primary" onClick={() => navigate("/tickets")}>
                View all <ArrowUpRight className="w-3 h-3 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {recentTickets.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between px-5 py-3 hover:bg-muted/50 transition-colors cursor-pointer group"
                  onClick={() => navigate(`/tickets/${t.id}`)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate group-hover:text-primary transition-colors">{t.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{t.description?.slice(0, 60)}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-3 shrink-0">
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${
                        t.status === "open"
                          ? "status-open"
                          : t.status === "in_progress"
                          ? "status-in-progress"
                          : t.status === "resolved"
                          ? "status-resolved"
                          : "status-closed"
                      }`}
                    >
                      {t.status === "in_progress" ? "In Progress" : t.status.charAt(0).toUpperCase() + t.status.slice(1)}
                    </Badge>
                    <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              ))}
              {recentTickets.length === 0 && (
                <p className="p-6 text-center text-sm text-muted-foreground">No tickets yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SLA Overdue Section */}
      {overdueTickets.length > 0 && (
        <Card className="glass-card border-destructive/30 hover:shadow-md transition-shadow animate-slide-up">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-destructive flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 animate-pulse" /> SLA Overdue ({overdueTickets.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {overdueTickets.slice(0, 5).map((t) => {
                const overdueMins = differenceInMinutes(new Date(), new Date(t.sla_deadline!));
                const overdueHrs = Math.floor(overdueMins / 60);
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between px-5 py-3 hover:bg-destructive/5 transition-colors cursor-pointer"
                    onClick={() => navigate(`/tickets/${t.id}`)}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{t.title}</p>
                      <p className="text-xs text-destructive mt-0.5">
                        <Timer className="w-3 h-3 inline mr-1" />
                        Overdue by {overdueHrs > 0 ? `${overdueHrs}h ${overdueMins % 60}m` : `${overdueMins}m`}
                      </p>
                    </div>
                    <Badge variant="destructive" className="text-[10px] animate-pulse">Overdue</Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Agent Performance (Admin/Agent only) */}
      {(isAdmin || isAgent) && agentStats.length > 0 && (
        <Card className="glass-card hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Users className="w-4 h-4" /> Agent Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {agentStats.map((agent: any) => (
                <div key={agent.name} className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                    {agent.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium truncate">{agent.name}</p>
                      <span className="text-xs text-muted-foreground">{agent.resolved}/{agent.assigned} resolved</span>
                    </div>
                    <Progress
                      value={agent.assigned > 0 ? (agent.resolved / agent.assigned) * 100 : 0}
                      className="h-2"
                    />
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-muted-foreground">Avg Time</p>
                    <p className="text-sm font-semibold">{agent.avgTime}m</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
