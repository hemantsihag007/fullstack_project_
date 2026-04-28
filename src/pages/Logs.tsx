import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, Search, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useState } from "react";

export default function LogsPage() {
  const [filters, setFilters] = useState({ search: "", action: "all" });

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["activity-logs", filters],
    queryFn: async () => {
      let q = supabase.from("activity_logs").select("*, profiles:user_id(full_name)").order("created_at", { ascending: false }).limit(200);
      if (filters.action !== "all") q = q.eq("action", filters.action);
      if (filters.search) q = q.ilike("action", `%${filters.search}%`);
      const { data } = await q;
      return data || [];
    },
  });

  const exportCSV = () => {
    const headers = ["Date", "User", "Action", "Entity Type", "Entity ID", "Details"];
    const rows = logs.map((l: any) => [
      l.created_at, l.profiles?.full_name || "", l.action, l.entity_type || "", l.entity_id || "", JSON.stringify(l.details || {}),
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "activity_logs.csv"; a.click();
    URL.revokeObjectURL(url);
    toast.success("Logs exported!");
  };

  const actions = [...new Set(logs.map((l) => l.action))];

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Activity Logs</h1>
          <p className="text-muted-foreground text-sm">System activity and audit trail</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCSV}><Download className="w-4 h-4 mr-1" /> Export CSV</Button>
      </div>

      <Card className="glass-card">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search logs..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} className="h-8" />
            </div>
            <Select value={filters.action} onValueChange={(v) => setFilters({ ...filters, action: v })}>
              <SelectTrigger className="w-[160px] h-8"><SelectValue placeholder="Action" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                {actions.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center p-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((l: any) => (
                <TableRow key={l.id}>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">{format(new Date(l.created_at), "MMM dd, HH:mm")}</TableCell>
                  <TableCell className="text-sm">{l.profiles?.full_name || "System"}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[10px]">{l.action}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{l.entity_type || "-"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{l.details ? JSON.stringify(l.details) : "-"}</TableCell>
                </TableRow>
              ))}
              {logs.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No logs found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
