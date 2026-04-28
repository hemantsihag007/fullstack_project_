import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Search, Filter, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { pickAgentForTicket, agentColor } from "@/lib/demo-agents";

const COLUMNS = [
  { id: "open", label: "Open", color: "border-blue-500" },
  { id: "in_progress", label: "In Progress", color: "border-amber-500" },
  { id: "resolved", label: "Resolved", color: "border-emerald-500" },
  { id: "closed", label: "Closed", color: "border-slate-500" },
];

export default function AdminTickets() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("all");
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const { data: tickets, isLoading } = useQuery({
    queryKey: ["admin-tickets-board"],
    queryFn: async () => {
      const { data } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const filtered = (tickets || []).filter((t: any) => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (priority !== "all" && t.priority !== priority) return false;
    return true;
  });

  const handleDrop = async (status: string) => {
    if (!draggedId) return;
    const ticket = (tickets || []).find((t: any) => t.id === draggedId);
    const { error } = await supabase.from("tickets").update({ status: status as any }).eq("id", draggedId);
    if (error) toast.error(error.message);
    else {
      toast.success(`Moved to ${status} — email logged to sandbox`);
      qc.invalidateQueries({ queryKey: ["admin-tickets-board"] });
      if (ticket) {
        const { simulateTicketStatusEmail } = await import("@/lib/email-simulator");
        const { data: creator } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", ticket.created_by)
          .maybeSingle();
        await simulateTicketStatusEmail({
          ticket: { ...ticket, status },
          newStatus: status,
          recipientEmail: `user-${ticket.created_by.slice(0, 8)}@local.test`,
          recipientUserId: ticket.created_by,
          recipientName: creator?.full_name,
        });
      }
    }
    setDraggedId(null);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold">Smart Ticket Control</h1>
        <p className="text-sm text-slate-400 mt-1">Drag tickets between columns to update status</p>
      </div>

      <Card className="p-3 bg-slate-900/50 border-slate-800 flex gap-3 items-center">
        <Search className="w-4 h-4 text-slate-500 ml-1" />
        <Input placeholder="Search tickets..." value={search} onChange={(e) => setSearch(e.target.value)} className="border-0 bg-transparent focus-visible:ring-0 text-sm" />
        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger className="w-36 bg-slate-800 border-slate-700"><Filter className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priority</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Badge variant="outline" className="bg-slate-800 border-slate-700">{filtered.length} tickets</Badge>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-purple-500" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {COLUMNS.map((col) => {
            const items = filtered.filter((t: any) => t.status === col.id);
            return (
              <div
                key={col.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(col.id)}
                className="bg-slate-900/30 rounded-xl border border-slate-800 p-3 min-h-[500px]"
              >
                <div className={`flex items-center justify-between mb-3 pb-2 border-b-2 ${col.color}`}>
                  <h3 className="text-sm font-semibold">{col.label}</h3>
                  <Badge variant="outline" className="bg-slate-800 border-slate-700 text-[10px]">{items.length}</Badge>
                </div>
                <div className="space-y-2">
                  {items.map((t: any) => {
                    const agent = pickAgentForTicket(t.id, t.category);
                    return (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={() => setDraggedId(t.id)}
                      className="p-3 bg-slate-800/60 hover:bg-slate-800 rounded-lg border border-slate-700/50 cursor-move transition-all hover:-translate-y-0.5 hover:shadow-lg"
                    >
                      <Link to={`/tickets/${t.id}`} className="block">
                        <p className="text-xs font-medium text-white truncate">{t.title}</p>
                        <div className="flex gap-1 mt-2">
                          <Badge className={`text-[9px] px-1.5 py-0 h-4 border-0 ${t.priority === "high" ? "bg-red-500/30 text-red-300" : t.priority === "medium" ? "bg-amber-500/30 text-amber-300" : "bg-blue-500/30 text-blue-300"}`}>
                            {t.priority}
                          </Badge>
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 bg-slate-900 border-slate-700">{t.category}</Badge>
                        </div>
                        <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-700/40">
                          <div className={`w-5 h-5 rounded-full bg-gradient-to-br ${agentColor(agent.name)} flex items-center justify-center text-[8px] font-bold text-white`}>
                            {agent.initials}
                          </div>
                          <span className="text-[10px] text-slate-300 truncate">{agent.name}</span>
                        </div>
                      </Link>
                    </div>
                    );
                  })}
                  {items.length === 0 && <p className="text-xs text-slate-600 text-center py-4">Drop tickets here</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
