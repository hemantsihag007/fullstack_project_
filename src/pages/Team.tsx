import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { UsersRound, Ticket, CheckCircle, Clock, Shield, Loader2, Trophy, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

export default function TeamPage() {
  const navigate = useNavigate();
  const { isAdmin, isAgent } = useAuth();

  const { data: agents = [], isLoading, error } = useQuery({
    queryKey: ["team-agents"],
    queryFn: async () => {
      const { data: roleData, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("role", ["admin", "support_agent"]);
      if (rolesError) throw rolesError;
      if (!roleData?.length) return [];

      const userIds = roleData.map((r) => r.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("user_id", userIds);
      if (profilesError) throw profilesError;

      const { data: tickets, error: ticketsError } = await supabase.from("tickets").select("assigned_agent, status, priority");
      if (ticketsError) throw ticketsError;

      return (profiles || []).map((profile) => {
        const role = roleData.find((entry) => entry.user_id === profile.user_id)?.role || "user";
        const assigned = (tickets || []).filter((ticket) => ticket.assigned_agent === profile.user_id);
        const resolved = assigned.filter((ticket) => ticket.status === "resolved" || ticket.status === "closed");
        const activeTickets = assigned.filter((ticket) => ticket.status === "open" || ticket.status === "in_progress").length;
        const urgentTickets = assigned.filter((ticket) => ticket.priority === "high" && ticket.status !== "closed" && ticket.status !== "resolved").length;

        return {
          ...profile,
          role,
          totalAssigned: assigned.length,
          totalResolved: resolved.length,
          activeTickets,
          urgentTickets,
          completionRate: assigned.length ? Math.round((resolved.length / assigned.length) * 100) : 0,
        };
      }).sort((a, b) => b.completionRate - a.completionRate || b.totalResolved - a.totalResolved);
    },
    enabled: isAdmin || isAgent,
  });

  if (!isAdmin && !isAgent) {
    return (
      <div className="space-y-6 animate-fade-in">
        <section className="premium-surface rounded-[1.75rem] border border-border/60 p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border border-primary/20 bg-primary/10">
            <UsersRound className="h-7 w-7 text-primary" />
          </div>
          <h1 className="mt-5 text-3xl font-bold">Team workspace</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            The team performance board is available for support agents and admins, with live workload, completion rate, and assignment visibility.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button className="gap-2" onClick={() => navigate('/tickets')}>Open Tickets <ArrowRight className="h-4 w-4" /></Button>
            <Button variant="outline" onClick={() => navigate('/help')}>Help Center</Button>
          </div>
        </section>
      </div>
    );
  }

  const topPerformer = agents[0];
  const totalAssigned = agents.reduce((sum, agent) => sum + agent.totalAssigned, 0);
  const totalActive = agents.reduce((sum, agent) => sum + agent.activeTickets, 0);
  const averageCompletion = agents.length ? Math.round(agents.reduce((sum, agent) => sum + agent.completionRate, 0) / agents.length) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <section className="premium-surface rounded-[1.75rem] border border-border/60 p-6 md:p-8">
        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr] xl:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Shield className="h-3.5 w-3.5" /> Team operations
            </div>
            <h1 className="mt-4 flex items-center gap-3 text-3xl font-bold"><UsersRound className="h-7 w-7 text-primary" /> Team</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              Track support agents, admins, active workload, and completion rate in a cleaner enterprise-style team board.
            </p>
          </div>

          <Card className="glass-card overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Top performer</p>
                  <p className="mt-2 text-xl font-bold">{topPerformer?.full_name || "No team member yet"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{topPerformer ? `${topPerformer.totalResolved} resolved • ${topPerformer.completionRate}% completion rate` : "Invite or assign agents to populate this board."}</p>
                </div>
                <div className="rounded-2xl border border-secondary/20 bg-secondary/10 p-3"><Trophy className="h-6 w-6 text-secondary" /></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {isLoading && <Card className="glass-card"><CardContent className="flex items-center justify-center gap-3 p-12 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin text-primary" /> Loading team metrics...</CardContent></Card>}
      {error && <Card className="glass-card border-destructive/30"><CardContent className="p-6 text-sm text-muted-foreground">Team data could not be loaded right now.</CardContent></Card>}

      {!isLoading && !error && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="glass-card"><CardContent className="pt-6 text-center"><p className="text-3xl font-bold">{agents.length}</p><p className="text-sm text-muted-foreground">Team Members</p></CardContent></Card>
            <Card className="glass-card"><CardContent className="pt-6 text-center"><p className="text-3xl font-bold">{averageCompletion}%</p><p className="text-sm text-muted-foreground">Avg. Completion</p></CardContent></Card>
            <Card className="glass-card"><CardContent className="pt-6 text-center"><p className="text-3xl font-bold">{totalActive}</p><p className="text-sm text-muted-foreground">Active Workload</p></CardContent></Card>
          </div>

          <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
            <Card className="glass-card">
              <CardHeader><CardTitle className="text-base">Team Snapshot</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-2xl border border-border/60 bg-background/60 p-4"><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Assigned tickets</p><p className="mt-2 text-3xl font-bold">{totalAssigned}</p></div>
                <div className="rounded-2xl border border-border/60 bg-background/60 p-4"><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Admins</p><p className="mt-2 text-3xl font-bold">{agents.filter((a) => a.role === 'admin').length}</p></div>
                <div className="rounded-2xl border border-border/60 bg-background/60 p-4"><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Support agents</p><p className="mt-2 text-3xl font-bold">{agents.filter((a) => a.role === 'support_agent').length}</p></div>
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              {agents.map((agent) => (
                <Card key={agent.user_id} className="glass-card hover-lift">
                  <CardContent className="pt-6">
                    <div className="mb-4 flex items-center gap-4">
                      <Avatar className="h-12 w-12 ring-4 ring-primary/10"><AvatarFallback className="bg-primary text-primary-foreground">{(agent.full_name || 'U').slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                      <div className="min-w-0 flex-1"><p className="truncate font-medium">{agent.full_name || 'Unnamed'}</p><Badge variant={agent.role === 'admin' ? 'default' : 'secondary'} className="mt-1 text-[10px]">{agent.role === 'admin' ? 'Admin' : 'Agent'}</Badge></div>
                      <div className="text-right"><p className="text-lg font-bold">{agent.completionRate}%</p><p className="text-[10px] text-muted-foreground">completion</p></div>
                    </div>
                    <div className="mb-4 rounded-2xl border border-border/60 bg-background/60 p-3">
                      <div className="mb-2 flex items-center justify-between text-xs"><span className="text-muted-foreground">Resolution performance</span><span className="font-medium">{agent.totalResolved}/{agent.totalAssigned || 0}</span></div>
                      <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary transition-all duration-500" style={{ width: `${agent.completionRate}%` }} /></div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-md bg-muted/50 p-2 text-center"><Ticket className="mx-auto mb-1 h-3 w-3 text-muted-foreground" /><p className="text-sm font-bold">{agent.totalAssigned}</p><p className="text-[9px] text-muted-foreground">Assigned</p></div>
                      <div className="rounded-md bg-muted/50 p-2 text-center"><CheckCircle className="mx-auto mb-1 h-3 w-3 text-success" /><p className="text-sm font-bold">{agent.totalResolved}</p><p className="text-[9px] text-muted-foreground">Resolved</p></div>
                      <div className="rounded-md bg-muted/50 p-2 text-center"><Clock className="mx-auto mb-1 h-3 w-3 text-warning" /><p className="text-sm font-bold">{agent.urgentTickets || agent.activeTickets}</p><p className="text-[9px] text-muted-foreground">Urgent</p></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {agents.length === 0 && <div className="col-span-full py-12 text-center text-muted-foreground"><UsersRound className="mx-auto mb-4 h-12 w-12 opacity-50" /><p>No team members found</p></div>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
