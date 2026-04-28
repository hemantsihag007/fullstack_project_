import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/hooks/useActivityLog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Shield, Users, Ticket, Loader2, Search, AlertTriangle, CheckCircle,
  Clock, TrendingUp, XCircle, FileText, BarChart3, Activity, Zap,
  UserCheck, Timer, Target, Brain, Bell, Settings, Eye,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { format, differenceInMinutes } from "date-fns";
import { useNavigate } from "react-router-dom";

// --- Sub-components ---

function StatCards({ stats }: { stats: any }) {
  const statCards = [
    { label: "Total Users", value: stats?.totalUsers || 0, icon: Users, color: "text-primary", bg: "bg-primary/10" },
    { label: "Total Tickets", value: stats?.totalTickets || 0, icon: Ticket, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Open", value: stats?.openTickets || 0, icon: Clock, color: "text-amber-500", bg: "bg-amber-500/10" },
    { label: "In Progress", value: stats?.inProgress || 0, icon: TrendingUp, color: "text-orange-500", bg: "bg-orange-500/10" },
    { label: "Resolved", value: stats?.resolved || 0, icon: CheckCircle, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Closed", value: stats?.closed || 0, icon: XCircle, color: "text-muted-foreground", bg: "bg-muted" },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {statCards.map((s) => (
        <Card key={s.label} className="glass-card hover:shadow-md transition-all hover:-translate-y-0.5">
          <CardContent className="p-4 flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${s.bg}`}>
              <s.icon className={`w-4 h-4 ${s.color}`} />
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{s.label}</p>
              <p className="text-xl font-bold">{s.value}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function AgentPerformanceTable({ agents, tickets }: { agents: any[]; tickets: any[] }) {
  const agentStats = agents.map((a) => {
    const assigned = tickets.filter((t) => t.assigned_agent === a.user_id);
    const resolved = assigned.filter((t) => t.status === "resolved" || t.status === "closed");
    const avgTime = resolved.length > 0
      ? Math.round(resolved.reduce((sum, t) => sum + (t.resolution_time_minutes || 0), 0) / resolved.length)
      : 0;
    const openCount = assigned.filter((t) => t.status === "open" || t.status === "in_progress").length;
    return { ...a, total: assigned.length, resolved: resolved.length, avgTime, openCount };
  });

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2"><UserCheck className="w-4 h-4" /> Agent Performance</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Agent</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-center">Assigned</TableHead>
              <TableHead className="text-center">Resolved</TableHead>
              <TableHead className="text-center">Open</TableHead>
              <TableHead className="text-center">Avg Resolution</TableHead>
              <TableHead className="text-center">Score</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agentStats.map((a) => {
              const score = a.total > 0 ? Math.round((a.resolved / a.total) * 100) : 0;
              return (
                <TableRow key={a.user_id} className="hover:bg-muted/50">
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {(a.full_name || "A").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium text-sm">{a.full_name || "Agent"}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">
                      {a.role === "admin" ? "Admin" : "Agent"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center font-semibold">{a.total}</TableCell>
                  <TableCell className="text-center text-emerald-500 font-semibold">{a.resolved}</TableCell>
                  <TableCell className="text-center text-amber-500 font-semibold">{a.openCount}</TableCell>
                  <TableCell className="text-center text-sm">
                    {a.avgTime > 0 ? (a.avgTime >= 60 ? `${Math.floor(a.avgTime / 60)}h ${a.avgTime % 60}m` : `${a.avgTime}m`) : "—"}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center gap-2 justify-center">
                      <Progress value={score} className="h-2 w-16" />
                      <span className={`text-xs font-bold ${score >= 70 ? "text-emerald-500" : score >= 40 ? "text-amber-500" : "text-destructive"}`}>{score}%</span>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {agentStats.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No agents found</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function SLAMonitor({ tickets }: { tickets: any[] }) {
  const activeTickets = tickets.filter((t) => t.sla_deadline && t.status !== "closed");
  const overdue = activeTickets.filter((t) => new Date(t.sla_deadline) < new Date() && t.status !== "resolved");
  const atRisk = activeTickets.filter((t) => {
    const deadline = new Date(t.sla_deadline);
    const now = new Date();
    const remaining = differenceInMinutes(deadline, now);
    return remaining > 0 && remaining < 60 && t.status !== "resolved";
  });

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2"><Timer className="w-4 h-4 text-destructive" /> SLA Monitor</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <p className="text-2xl font-black text-destructive">{overdue.length}</p>
            <p className="text-[10px] text-muted-foreground uppercase">Overdue</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <p className="text-2xl font-black text-amber-500">{atRisk.length}</p>
            <p className="text-[10px] text-muted-foreground uppercase">At Risk</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <p className="text-2xl font-black text-emerald-500">{activeTickets.length - overdue.length - atRisk.length}</p>
            <p className="text-[10px] text-muted-foreground uppercase">On Track</p>
          </div>
        </div>
        {overdue.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-destructive flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Overdue Tickets</p>
            {overdue.slice(0, 5).map((t) => (
              <div key={t.id} className="flex items-center justify-between p-2 rounded-lg bg-destructive/5 border border-destructive/10 text-sm">
                <span className="truncate max-w-[200px]">{t.title}</span>
                <Badge variant="destructive" className="text-[10px]">
                  {Math.round(differenceInMinutes(new Date(), new Date(t.sla_deadline)))}m overdue
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RecentActivityLog({ logs }: { logs: any[] }) {
  const actionIcons: Record<string, any> = {
    status_changed: TrendingUp,
    ticket_created: Ticket,
    comment_added: FileText,
    role_changed: Shield,
    ticket_assigned: UserCheck,
    feedback_submitted: CheckCircle,
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2"><Activity className="w-4 h-4" /> Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {logs.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No recent activity</p>}
          {logs.map((log) => {
            const Icon = actionIcons[log.action] || Activity;
            return (
              <div key={log.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                <div className="p-1.5 rounded-lg bg-primary/10 mt-0.5">
                  <Icon className="w-3 h-3 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{log.action.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())}</p>
                  <p className="text-[10px] text-muted-foreground">{format(new Date(log.created_at), "MMM dd, HH:mm")}</p>
                </div>
                {log.entity_type && <Badge variant="outline" className="text-[10px] shrink-0">{log.entity_type}</Badge>}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function UserManagement({ users, searchUser, setSearchUser, changeRole }: any) {
  const filteredUsers = users.filter((u: any) =>
    !searchUser || (u.full_name || "").toLowerCase().includes(searchUser.toLowerCase())
  );

  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2"><Users className="w-4 h-4" /> User Management</CardTitle>
          <div className="flex items-center gap-2 w-64">
            <Search className="w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search users..." value={searchUser} onChange={(e: any) => setSearchUser(e.target.value)} className="h-8" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-semibold">User</TableHead>
              <TableHead className="font-semibold">Current Role</TableHead>
              <TableHead className="font-semibold">Change Role</TableHead>
              <TableHead className="font-semibold">Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((u: any) => (
              <TableRow key={u.id} className="hover:bg-muted/50 transition-colors">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        {(u.full_name || "U").slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">{u.full_name || "No name"}</p>
                      <p className="text-xs text-muted-foreground">{u.phone || "No phone"}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {u.roles.map((r: string) => (
                    <Badge key={r} variant="outline" className={`text-[10px] mr-1 ${r === "admin" ? "border-destructive/50 text-destructive" : r === "support_agent" ? "border-primary/50 text-primary" : ""}`}>
                      {r === "support_agent" ? "Agent" : r.charAt(0).toUpperCase() + r.slice(1)}
                    </Badge>
                  ))}
                </TableCell>
                <TableCell>
                  <Select value={u.roles[0] || "user"} onValueChange={(v: string) => changeRole.mutate({ userId: u.user_id, role: v })}>
                    <SelectTrigger className="h-8 w-[140px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="support_agent">Support Agent</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{format(new Date(u.created_at), "MMM dd, yyyy")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function TicketCategoryBreakdown({ tickets }: { tickets: any[] }) {
  const categories = ["IT", "Billing", "Complaint", "General"];
  const priorities = ["high", "medium", "low"];

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2"><BarChart3 className="w-4 h-4" /> Category Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {categories.map((cat) => {
            const catTickets = tickets.filter((t) => t.category === cat);
            const pct = tickets.length > 0 ? Math.round((catTickets.length / tickets.length) * 100) : 0;
            return (
              <div key={cat}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">{cat}</span>
                  <span className="text-muted-foreground">{catTickets.length} ({pct}%)</span>
                </div>
                <Progress value={pct} className="h-2" />
                <div className="flex gap-2 mt-1">
                  {priorities.map((p) => {
                    const count = catTickets.filter((t) => t.priority === p).length;
                    if (count === 0) return null;
                    return (
                      <Badge key={p} variant="outline" className={`text-[9px] ${p === "high" ? "text-destructive" : p === "medium" ? "text-amber-500" : "text-emerald-500"}`}>
                        {p}: {count}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// --- Main Admin Page ---

export default function AdminPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [searchUser, setSearchUser] = useState("");

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data: profiles } = await supabase.from("profiles").select("*");
      const { data: roles } = await supabase.from("user_roles").select("*");
      return (profiles || []).map((p) => ({
        ...p,
        roles: (roles || []).filter((r) => r.user_id === p.user_id).map((r) => r.role),
      }));
    },
  });

  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [totalRes, openRes, progressRes, resolvedRes, closedRes, usersRes] = await Promise.all([
        supabase.from("tickets").select("*", { count: "exact", head: true }),
        supabase.from("tickets").select("*", { count: "exact", head: true }).eq("status", "open"),
        supabase.from("tickets").select("*", { count: "exact", head: true }).eq("status", "in_progress"),
        supabase.from("tickets").select("*", { count: "exact", head: true }).eq("status", "resolved"),
        supabase.from("tickets").select("*", { count: "exact", head: true }).eq("status", "closed"),
        supabase.from("profiles").select("*", { count: "exact", head: true }),
      ]);
      return {
        totalTickets: totalRes.count || 0,
        openTickets: openRes.count || 0,
        inProgress: progressRes.count || 0,
        resolved: resolvedRes.count || 0,
        closed: closedRes.count || 0,
        totalUsers: usersRes.count || 0,
      };
    },
  });

  const { data: allTickets = [] } = useQuery({
    queryKey: ["admin-all-tickets"],
    queryFn: async () => {
      const { data } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const { data: agents = [] } = useQuery({
    queryKey: ["admin-agents"],
    queryFn: async () => {
      const { data: roleData } = await supabase.from("user_roles").select("user_id, role").in("role", ["support_agent", "admin"]);
      if (!roleData?.length) return [];
      const userIds = roleData.map((r) => r.user_id);
      const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
      return roleData.map((r) => ({
        user_id: r.user_id,
        role: r.role,
        full_name: profiles?.find((p) => p.user_id === r.user_id)?.full_name || "Agent",
      }));
    },
  });

  const { data: activityLogs = [] } = useQuery({
    queryKey: ["admin-activity-logs"],
    queryFn: async () => {
      const { data } = await supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(20);
      return data || [];
    },
  });

  const changeRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      await supabase.from("user_roles").delete().eq("user_id", userId);
      await supabase.from("user_roles").insert({ user_id: userId, role: role as any });
      await logActivity("role_changed", "user", userId, { new_role: role });
    },
    onSuccess: () => {
      toast.success("Role updated!");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const forceCloseAll = useMutation({
    mutationFn: async () => {
      await supabase.from("tickets").update({ status: "closed" as any }).eq("status", "open");
      await logActivity("force_close_all", "system", undefined, { action: "Closed all open tickets" });
    },
    onSuccess: () => {
      toast.success("All open tickets force closed");
      queryClient.invalidateQueries({ queryKey: ["admin-stats", "admin-all-tickets"] });
    },
  });

  if (isLoading) return <div className="flex items-center justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Shield className="w-6 h-6 text-primary" /> Admin Control Center</h1>
          <p className="text-muted-foreground text-sm">System management, AI insights, and team performance</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/logs")}>
            <FileText className="w-4 h-4 mr-1" /> Audit Logs
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/analytics")}>
            <BarChart3 className="w-4 h-4 mr-1" /> Analytics
          </Button>
          <Button variant="destructive" size="sm" onClick={() => forceCloseAll.mutate()} disabled={forceCloseAll.isPending}>
            <XCircle className="w-4 h-4 mr-1" /> Force Close All
          </Button>
        </div>
      </div>

      <StatCards stats={stats} />

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="overview" className="gap-1.5"><Eye className="w-3.5 h-3.5" /> Overview</TabsTrigger>
          <TabsTrigger value="agents" className="gap-1.5"><UserCheck className="w-3.5 h-3.5" /> Agent Performance</TabsTrigger>
          <TabsTrigger value="users" className="gap-1.5"><Users className="w-3.5 h-3.5" /> User Management</TabsTrigger>
          <TabsTrigger value="sla" className="gap-1.5"><Timer className="w-3.5 h-3.5" /> SLA Monitor</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TicketCategoryBreakdown tickets={allTickets} />
            <RecentActivityLog logs={activityLogs} />
            <SLAMonitor tickets={allTickets} />
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Brain className="w-4 h-4 text-primary" /> AI System Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-sm font-medium">AI Auto-Reply</span>
                  </div>
                  <Badge className="bg-emerald-500/20 text-emerald-600 text-[10px]">Active</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-sm font-medium">Smart Classification</span>
                  </div>
                  <Badge className="bg-emerald-500/20 text-emerald-600 text-[10px]">Active</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-sm font-medium">Emergency Decision Engine</span>
                  </div>
                  <Badge className="bg-emerald-500/20 text-emerald-600 text-[10px]">Active</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-primary/10 border border-primary/20">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    <span className="text-sm font-medium">SLA Prediction</span>
                  </div>
                  <Badge className="bg-primary/20 text-primary text-[10px]">Running</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="agents">
          <AgentPerformanceTable agents={agents} tickets={allTickets} />
        </TabsContent>

        <TabsContent value="users">
          <UserManagement users={users} searchUser={searchUser} setSearchUser={setSearchUser} changeRole={changeRole} />
        </TabsContent>

        <TabsContent value="sla">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SLAMonitor tickets={allTickets} />
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500" /> Escalation Rules</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { rule: "SLA < 30 min remaining → Auto-escalate to Team Lead", status: "Active" },
                  { rule: "High priority unassigned > 5 min → Alert all agents", status: "Active" },
                  { rule: "SLA breached → Notify admin + log incident", status: "Active" },
                  { rule: "3+ overdue tickets on agent → Redistribute workload", status: "Active" },
                ].map((r, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50 border border-border/50">
                    <span className="text-sm">{r.rule}</span>
                    <Badge variant="outline" className="text-[10px] text-emerald-500 border-emerald-500/30">{r.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
