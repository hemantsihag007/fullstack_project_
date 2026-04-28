import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollText } from "lucide-react";

export default function AdminAuditLogs() {
  const { data: logs } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: async () => (await supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(100)).data || [],
    refetchInterval: 10000,
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-500 to-slate-700 flex items-center justify-center shadow-lg">
          <ScrollText className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Audit Logs</h1>
          <p className="text-sm text-slate-400">Complete system-wide action history ({logs?.length || 0} entries)</p>
        </div>
      </div>

      <Card className="p-5 bg-slate-900/50 border-slate-800">
        <Table>
          <TableHeader>
            <TableRow className="border-slate-800">
              <TableHead className="text-slate-400">Timestamp</TableHead>
              <TableHead className="text-slate-400">Action</TableHead>
              <TableHead className="text-slate-400">Entity</TableHead>
              <TableHead className="text-slate-400">User</TableHead>
              <TableHead className="text-slate-400">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(logs || []).map((l: any) => (
              <TableRow key={l.id} className="border-slate-800">
                <TableCell className="text-xs text-slate-400 font-mono">{new Date(l.created_at).toLocaleString()}</TableCell>
                <TableCell><Badge variant="outline" className="bg-slate-800 border-slate-700 text-[10px]">{l.action}</Badge></TableCell>
                <TableCell className="text-xs">{l.entity_type || "—"}</TableCell>
                <TableCell className="text-xs font-mono text-slate-500">{l.user_id?.slice(0, 8) || "—"}</TableCell>
                <TableCell className="text-xs text-slate-400 max-w-xs truncate">{JSON.stringify(l.details) || "—"}</TableCell>
              </TableRow>
            ))}
            {!logs?.length && <TableRow><TableCell colSpan={5} className="text-center text-slate-500 py-8">No audit logs</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
