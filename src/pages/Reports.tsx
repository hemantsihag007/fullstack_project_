import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, FileText, PieChart, TrendingUp, Clock, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { format, subDays, startOfMonth, endOfMonth } from "date-fns";

export default function ReportsPage() {
  const { user } = useAuth();

  const { data: tickets = [] } = useQuery({
    queryKey: ["reports-tickets"],
    queryFn: async () => {
      const { data } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const now = new Date();
  const thisMonth = tickets.filter(t => new Date(t.created_at) >= startOfMonth(now) && new Date(t.created_at) <= endOfMonth(now));
  const lastMonth = tickets.filter(t => {
    const d = new Date(t.created_at);
    return d >= startOfMonth(subDays(startOfMonth(now), 1)) && d <= endOfMonth(subDays(startOfMonth(now), 1));
  });

  const resolved = thisMonth.filter(t => t.status === "resolved" || t.status === "closed");
  const avgResolution = resolved.length > 0
    ? Math.round(resolved.reduce((s, t) => s + (t.resolution_time_minutes || 0), 0) / resolved.length)
    : 0;

  const downloadReport = (type: string) => {
    let csv = "";
    if (type === "monthly") {
      csv = "ID,Title,Status,Priority,Category,Created,Resolved\n";
      thisMonth.forEach(t => {
        csv += `${t.id},${t.title.replace(/,/g, ";")},${t.status},${t.priority},${t.category},${t.created_at},${t.resolved_at || "N/A"}\n`;
      });
    } else if (type === "sla") {
      csv = "ID,Title,SLA Deadline,Status,Overdue\n";
      tickets.filter(t => t.sla_deadline).forEach(t => {
        const overdue = t.sla_deadline && new Date(t.sla_deadline) < now && t.status !== "resolved" && t.status !== "closed";
        csv += `${t.id},${t.title.replace(/,/g, ";")},${t.sla_deadline},${t.status},${overdue ? "Yes" : "No"}\n`;
      });
    } else {
      csv = "ID,Title,Status,Priority,Category,Created\n";
      tickets.forEach(t => {
        csv += `${t.id},${t.title.replace(/,/g, ";")},${t.status},${t.priority},${t.category},${t.created_at}\n`;
      });
    }
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}-report-${format(now, "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reportCards = [
    {
      title: "Monthly Summary",
      description: "Overview of tickets created, resolved, and pending this month",
      icon: PieChart,
      stats: [
        { label: "Created", value: thisMonth.length },
        { label: "Resolved", value: resolved.length },
        { label: "Pending", value: thisMonth.filter(t => t.status === "open" || t.status === "in_progress").length },
      ],
      type: "monthly",
    },
    {
      title: "SLA Compliance",
      description: "Track SLA adherence and overdue tickets",
      icon: Clock,
      stats: [
        { label: "With SLA", value: tickets.filter(t => t.sla_deadline).length },
        { label: "Overdue", value: tickets.filter(t => t.sla_deadline && new Date(t.sla_deadline) < now && t.status !== "resolved" && t.status !== "closed").length },
        { label: "Avg Resolution", value: `${avgResolution}m` },
      ],
      type: "sla",
    },
    {
      title: "Full Export",
      description: "Download all ticket data as CSV for external analysis",
      icon: FileText,
      stats: [
        { label: "Total Tickets", value: tickets.length },
        { label: "Categories", value: new Set(tickets.map(t => t.category)).size },
        { label: "Agents", value: new Set(tickets.filter(t => t.assigned_agent).map(t => t.assigned_agent)).size },
      ],
      type: "all",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-muted-foreground">Generate and download detailed reports</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reportCards.map((report) => (
          <Card key={report.type} className="glass-card hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-lg bg-primary/10">
                  <report.icon className="h-5 w-5 text-primary" />
                </div>
                <Badge variant="outline" className="text-xs">CSV</Badge>
              </div>
              <CardTitle className="text-lg mt-2">{report.title}</CardTitle>
              <CardDescription>{report.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {report.stats.map((stat) => (
                  <div key={stat.label} className="text-center p-2 rounded-md bg-muted/50">
                    <p className="text-lg font-bold">{stat.value}</p>
                    <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>
              <Button className="w-full" variant="outline" onClick={() => downloadReport(report.type)}>
                <Download className="h-4 w-4 mr-2" />
                Download Report
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Trend comparison */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Month-over-Month Comparison
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-muted/50 text-center">
              <p className="text-2xl font-bold">{thisMonth.length}</p>
              <p className="text-xs text-muted-foreground">This Month</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50 text-center">
              <p className="text-2xl font-bold">{lastMonth.length}</p>
              <p className="text-xs text-muted-foreground">Last Month</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50 text-center">
              <p className="text-2xl font-bold">
                {lastMonth.length > 0 ? `${Math.round(((thisMonth.length - lastMonth.length) / lastMonth.length) * 100)}%` : "N/A"}
              </p>
              <p className="text-xs text-muted-foreground">Change</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50 text-center">
              <p className="text-2xl font-bold">{avgResolution}m</p>
              <p className="text-xs text-muted-foreground">Avg Resolution</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
